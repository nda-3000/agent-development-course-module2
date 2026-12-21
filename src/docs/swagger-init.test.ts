import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

type Element = { type: unknown; props: object | null; children: unknown[] };
type System = {
  React: {
    createElement: (
      type: unknown,
      props: object | null,
      ...children: unknown[]
    ) => Element;
  };
  getComponent: (name: string) => unknown;
};
type Wrapper = (original: unknown, system: System) => () => Element | null;
type Config = {
  validatorUrl?: unknown;
  plugins?: (() => { wrapComponents: Record<string, Wrapper> })[];
};

// Runs swagger-init.js with a stub SwaggerUIBundle and returns its config.
function loadConfig(): Config {
  const code = readFileSync(
    fileURLToPath(import.meta.resolve("./swagger-init.js")),
    "utf8",
  );
  let config: Config = {};
  runInNewContext(code, {
    SwaggerUIBundle: (value: Config) => {
      config = value;
    },
  });
  return config;
}

function wrapper(name: string): Wrapper {
  const wrap = (loadConfig().plugins ?? [])
    .map((plugin) => plugin().wrapComponents[name])
    .find((found) => found !== undefined);
  if (wrap === undefined) {
    throw new Error(`No wrapper for ${name}`);
  }
  return wrap;
}

const system: System = {
  React: {
    createElement: (type, props, ...children) => ({ type, props, children }),
  },
  getComponent: (name) => name,
};

describe("swagger-init.js", () => {
  it("turns off the online validator badge", () => {
    expect(loadConfig().validatorUrl).toBeNull();
  });

  it("renders no Authorize button", () => {
    expect(wrapper("authorizeBtn")(null, system)()).toBeNull();
  });

  it("renders a closed padlock that is not a button", () => {
    const lock = wrapper("authorizeOperationBtn")(null, system)();

    expect(lock?.type).toBe("span");
    expect(lock?.props).not.toHaveProperty("onClick");
    expect(lock?.children).toEqual([
      {
        type: "LockAuthOperationIcon",
        props: { className: "locked" },
        children: [],
      },
    ]);
  });
});
