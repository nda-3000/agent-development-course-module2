import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app.ts";

describe("GET /docs", () => {
  it("serves the Swagger UI page without a session", async () => {
    const res = await request(app).get("/docs");

    expect(res.status).toBe(200);
    expect(res.type).toBe("text/html");
    expect(res.text).toContain('id="swagger-ui"');
  });

  it("serves the page with an unknown session cookie", async () => {
    const res = await request(app)
      .get("/docs")
      .set("Cookie", "session=unknown");

    expect(res.status).toBe(200);
  });

  it("loads the page's files only from /docs", async () => {
    const res = await request(app).get("/docs");
    const urls = [...res.text.matchAll(/(?:src|href)="([^"]+)"/g)].map(
      (match) => match[1] ?? "",
    );

    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(url).toMatch(/^\/docs\//);
      expect((await request(app).get(url)).status).toBe(200);
    }
  });
});

describe("GET /docs/openapi.yaml", () => {
  it("serves the description as YAML without a session", async () => {
    const res = await request(app).get("/docs/openapi.yaml");

    expect(res.status).toBe(200);
    expect(res.type).toBe("application/yaml");
    expect(res.text).toMatch(/^openapi: 3\.1\./);
  });
});

describe("other paths under /docs", () => {
  it("answer 404 like any unknown path", async () => {
    const res = await request(app).get("/docs/foo");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Route not found" });
  });
});
