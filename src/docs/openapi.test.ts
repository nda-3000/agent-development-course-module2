import { fileURLToPath } from "node:url";
import SwaggerParser from "@apidevtools/swagger-parser";
import express, { Router } from "express";
import { describe, expect, it } from "vitest";
import { app } from "../app.ts";

const specFile = fileURLToPath(import.meta.resolve("../../docs/openapi.yaml"));

const HTTP_METHODS = new Set([
  "get",
  "put",
  "post",
  "delete",
  "options",
  "head",
  "patch",
  "trace",
]);

// Not API routes: the docs page and its files.
const IGNORED_PREFIX = "/docs";

// A literal segment or a named param (":id"). Anything else, such as "*splat"
// or an optional "{...}" group, needs a rule below before it can be compared.
const SUPPORTED_PATH = /^(\/([\w-]+|:\w+))*\/?$/;

type RouteLike = { path: unknown; stack: { method?: unknown }[] };
type LayerLike = { route?: RouteLike; handle: unknown; rawPath?: unknown };
type StackLike = { stack: LayerLike[] };

function isRouter(handle: unknown): handle is StackLike {
  return (
    typeof handle === "function" &&
    Array.isArray((handle as { stack?: unknown }).stack)
  );
}

function checkedPath(path: unknown): string {
  if (typeof path !== "string" || !SUPPORTED_PATH.test(path)) {
    throw new Error(`Unsupported route path: ${String(path)}`);
  }
  return path === "/" ? "" : path.replace(/\/$/, "");
}

// "GET /media/{id}" for every route of the app, nested routers included.
function routeOperations(router: StackLike, prefix = ""): string[] {
  const operations: string[] = [];
  for (const layer of router.stack) {
    if (layer.route !== undefined) {
      const path = `${prefix}${checkedPath(layer.route.path)}` || "/";
      if (path.startsWith(IGNORED_PREFIX)) {
        continue;
      }
      for (const { method } of layer.route.stack) {
        if (typeof method !== "string") {
          throw new Error(`Route without a single method: ${path}`);
        }
        operations.push(
          `${method.toUpperCase()} ${path.replace(/:(\w+)/g, "{$1}")}`,
        );
      }
    } else if (isRouter(layer.handle)) {
      const mountPath = `${prefix}${checkedPath(layer.rawPath)}`;
      if (!mountPath.startsWith(IGNORED_PREFIX)) {
        operations.push(...routeOperations(layer.handle, mountPath));
      }
    }
  }
  return [...new Set(operations)].sort();
}

async function specOperations(): Promise<string[]> {
  const spec = await SwaggerParser.validate(specFile);
  const operations: string[] = [];
  for (const [path, item] of Object.entries<object | undefined>(
    spec.paths ?? {},
  )) {
    for (const key of Object.keys(item ?? {})) {
      if (HTTP_METHODS.has(key)) {
        operations.push(`${key.toUpperCase()} ${path}`);
      }
    }
  }
  return operations.sort();
}

describe("docs/openapi.yaml", () => {
  it("is a valid OpenAPI document", async () => {
    await expect(SwaggerParser.validate(specFile)).resolves.toBeDefined();
  });

  it("describes exactly the routes of the API", async () => {
    expect(await specOperations()).toEqual(routeOperations(app.router));
  });
});

describe("routeOperations", () => {
  it("finds app routes and routes of nested routers", () => {
    const notes = Router();
    notes.get("/", () => undefined);
    const media = Router();
    media.use("/:id/notes", notes);
    const probe = express();
    probe.get("/health", () => undefined);
    probe.use("/media", media);
    probe.use(
      "/docs",
      Router().get("/", () => undefined),
    );

    expect(routeOperations(probe.router)).toEqual([
      "GET /health",
      "GET /media/{id}/notes",
    ]);
  });

  it("fails on path syntax it cannot compare", () => {
    const probe = express();
    probe.get("/files/*splat", () => undefined);

    expect(() => routeOperations(probe.router)).toThrow(
      "Unsupported route path: /files/*splat",
    );
  });
});
