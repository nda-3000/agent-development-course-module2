import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });
});

describe("GET /media sorted", () => {
  // Created in this order, so the newest is last.
  const items = [
    { title: "Rated 4, older", status: "completed", rating: 4 },
    { title: "Planned, older", status: "planned" },
    { title: "Rated 5", status: "completed", rating: 5 },
    { title: "Completed, unrated", status: "completed" },
    { title: "Rated 4, newer", status: "completed", rating: 4 },
    { title: "Rated 2", status: "completed", rating: 2 },
    { title: "Planned, newer", status: "planned" },
  ];

  beforeEach(async () => {
    for (const item of items) {
      await agent.post("/media").send({ type: "book", ...item });
    }
  });

  // Everything but the items; z.object drops the items when it parses.
  const pageInfo = z.object({
    page: z.number(),
    perPage: z.number(),
    totalItems: z.number(),
    totalPages: z.number(),
  });
  // The whole response, with no fields beyond today's.
  const listBody = z.strictObject({
    ...pageInfo.shape,
    items: z.array(z.object({ title: z.string() })),
  });

  function titles(body: unknown): string[] {
    return listBody.parse(body).items.map((item) => item.title);
  }

  it("sorts by rating, highest first, unrated last, ties newest first", async () => {
    const res = await agent.get("/media?sort=rating");

    expect(res.status).toBe(200);
    expect(titles(res.body)).toEqual([
      "Rated 5",
      "Rated 4, newer",
      "Rated 4, older",
      "Rated 2",
      "Planned, newer",
      "Completed, unrated",
      "Planned, older",
    ]);
  });

  it("keeps today's order for sort=newest and without sort", async () => {
    const newest = await agent.get("/media?sort=newest");
    const unsorted = await agent.get("/media");

    expect(newest.status).toBe(200);
    expect(newest.body).toEqual(unsorted.body);
    expect(titles(newest.body)).toEqual(
      items.map((item) => item.title).reverse(),
    );
  });

  it("filters, then sorts, then pages, with totals that ignore sort", async () => {
    const sorted = await agent.get(
      "/media?status=completed&sort=rating&page=2&perPage=2",
    );
    const unsorted = await agent.get(
      "/media?status=completed&page=2&perPage=2",
    );

    expect(titles(sorted.body)).toEqual(["Rated 4, older", "Rated 2"]);
    expect(pageInfo.parse(sorted.body)).toEqual(pageInfo.parse(unsorted.body));
    expect(pageInfo.parse(sorted.body)).toMatchObject({
      page: 2,
      perPage: 2,
      totalItems: 5,
    });
  });

  it.each(["sort=title", "sort=RATING", "sort=", "sort=rating&sort=newest"])(
    "rejects %s",
    async (query) => {
      const res = await agent.get(`/media?${query}`);

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("errors.sort");
    },
  );
});

describe("GET /media filtered by type", () => {
  // Created in this order, so the newest is last.
  const items = [
    { title: "Book, completed", type: "book", status: "completed", rating: 3 },
    { title: "Movie A", type: "movie", status: "completed", rating: 2 },
    { title: "Book, planned", type: "book", status: "planned" },
    { title: "Movie B", type: "movie", status: "completed", rating: 5 },
    { title: "Series", type: "series", status: "planned" },
    { title: "Movie C", type: "movie", status: "planned" },
    { title: "Movie D", type: "movie", status: "completed", rating: 4 },
  ];

  beforeEach(async () => {
    for (const item of items) {
      await agent.post("/media").send(item);
    }
  });

  const listBody = z.strictObject({
    page: z.number(),
    perPage: z.number(),
    totalItems: z.number(),
    totalPages: z.number(),
    items: z.array(z.object({ title: z.string(), type: z.string() })),
  });

  function titles(body: unknown): string[] {
    return listBody.parse(body).items.map((item) => item.title);
  }

  it("lists only items of the requested type", async () => {
    const res = await agent.get("/media?type=book");

    expect(res.status).toBe(200);
    expect(titles(res.body)).toEqual(["Book, planned", "Book, completed"]);
    expect(res.body).toMatchObject({ totalItems: 2, totalPages: 1 });
  });

  it("lists all types without type", async () => {
    const res = await agent.get("/media");

    expect(titles(res.body)).toEqual(items.map((item) => item.title).reverse());
  });

  it("combines type and status by AND", async () => {
    const res = await agent.get("/media?type=book&status=completed");

    expect(titles(res.body)).toEqual(["Book, completed"]);
    expect(res.body).toMatchObject({ totalItems: 1, totalPages: 1 });
  });

  it("filters, then sorts, then pages, with totals of the filtered list", async () => {
    const res = await agent.get(
      "/media?type=movie&sort=rating&page=2&perPage=2",
    );

    expect(res.status).toBe(200);
    expect(titles(res.body)).toEqual(["Movie A", "Movie C"]);
    expect(res.body).toMatchObject({
      page: 2,
      perPage: 2,
      totalItems: 4,
      totalPages: 2,
    });
  });

  it("returns an empty list when the user has no items of the type", async () => {
    const res = await agent.get("/media?type=game");

    expect(res.status).toBe(200);
    expect(listBody.parse(res.body)).toEqual({
      items: [],
      page: 1,
      perPage: 20,
      totalItems: 0,
      totalPages: 0,
    });
  });

  it("returns an empty page past the end with totals of the filtered list", async () => {
    const res = await agent.get("/media?type=book&page=99");

    expect(res.status).toBe(200);
    expect(listBody.parse(res.body)).toMatchObject({
      items: [],
      page: 99,
      totalItems: 2,
      totalPages: 1,
    });
  });

  it.each([
    "type=podcast",
    "type=Book",
    "type=",
    "type=book&type=movie",
    "type=book&type=book",
  ])("rejects %s", async (query) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type");
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });
});
