import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { parse } from "yaml";
import { app } from "../app.ts";

// The parts of an Express router that the test reads. `rawPath` is missing
// from the Express types.
type Layer = {
  rawPath?: unknown;
  route?: { path: string; methods: Record<string, boolean> };
  handle: { stack?: Layer[] };
};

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

function listRoutes(stack: Layer[], prefix = ""): string[] {
  return stack.flatMap((layer) => {
    if (layer.route !== undefined) {
      const path = `${prefix}${layer.route.path}`
        .replace(/(?<=.)\/$/, "")
        .replace(/:(\w+)/g, "{$1}");
      return Object.keys(layer.route.methods).map(
        (method) => `${method.toUpperCase()} ${path}`,
      );
    }
    if (layer.handle.stack === undefined) {
      return [];
    }
    if (typeof layer.rawPath !== "string") {
      throw new Error("Cannot read the path of a nested router");
    }
    const path = layer.rawPath === "/" ? "" : layer.rawPath;
    return listRoutes(layer.handle.stack, `${prefix}${path}`);
  });
}

function listDescribedRoutes(): string[] {
  const { paths } = parse(readFileSync("docs/openapi.yaml", "utf8")) as {
    paths: Record<string, Record<string, unknown>>;
  };
  return Object.entries(paths).flatMap(([path, item]) =>
    Object.keys(item)
      .filter((key) => HTTP_METHODS.has(key))
      .map((method) => `${method.toUpperCase()} ${path}`),
  );
}

it("describes every route in docs/openapi.yaml, and only them", () => {
  const routes = listRoutes(app.router.stack as unknown as Layer[]).filter(
    (route) => !/ \/docs(\/|$)/.test(route),
  );

  expect(routes).toContain("GET /media/{id}");
  expect(listDescribedRoutes().sort()).toEqual(routes.sort());
});
