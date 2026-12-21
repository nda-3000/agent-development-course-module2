import { fileURLToPath } from "node:url";
import { Router } from "express";

// Every file the page needs is served from here, so the page works offline.
const pageFile = fileURLToPath(import.meta.resolve("./swagger.html"));
const initFile = fileURLToPath(import.meta.resolve("./swagger-init.js"));
const specFile = fileURLToPath(import.meta.resolve("../../docs/openapi.yaml"));
const swaggerCss = fileURLToPath(
  import.meta.resolve("swagger-ui-dist/swagger-ui.css"),
);
const swaggerJs = fileURLToPath(
  import.meta.resolve("swagger-ui-dist/swagger-ui-bundle.js"),
);

export const docsRouter = Router();

docsRouter.get("/", (_req, res) => {
  res.sendFile(pageFile);
});
docsRouter.get("/openapi.yaml", (_req, res) => {
  res.type("application/yaml").sendFile(specFile);
});
docsRouter.get("/swagger-init.js", (_req, res) => {
  res.sendFile(initFile);
});
docsRouter.get("/swagger-ui.css", (_req, res) => {
  res.sendFile(swaggerCss);
});
docsRouter.get("/swagger-ui-bundle.js", (_req, res) => {
  res.sendFile(swaggerJs);
});
