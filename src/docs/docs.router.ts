import { join } from "node:path";
import { Router } from "express";
import swaggerUi from "swagger-ui-express";

const DOCS_DIR = join(import.meta.dirname, "../../docs");

export const docsRouter = Router();

docsRouter.get("/openapi.yaml", (_req, res) => {
  res.sendFile("openapi.yaml", { root: DOCS_DIR });
});

docsRouter.use(swaggerUi.serve);
docsRouter.get(
  "/",
  swaggerUi.setup(undefined, {
    swaggerOptions: {
      url: "/docs/openapi.yaml",
      // Keep the page off the public validator service.
      validatorUrl: null,
    },
  }),
);
