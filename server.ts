import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
import dotenv from "dotenv";

dotenv.config();

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Reuse the existing CommonJS Express routers unchanged to preserve all API contracts,
// authentication, file uploads, and JSON storage behavior.
const adminRouter = require("./server/system/admin.js");
const mediaRouter = require("./server/system/media.js");
const textMachineRouter = require("./server/system/textmachine.js");
const reviewsMachineRouter = require("./server/system/reviewsmachine.js");
const viewsRouter = require("./server/system/views.js");
const demandeAvisRouter = require("./server/system/demandeavis.js");

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

async function createServer() {
  const app = express();

  const projectsDirectory = path.join(__dirname, "server", "system", "projects");
  if (!fs.existsSync(projectsDirectory)) {
    fs.mkdirSync(projectsDirectory, { recursive: true });
  }

  app.use(
    cors({
      origin: true,
      credentials: true,
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "Accept"],
    })
  );

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ extended: true, limit: "50mb" }));

  // Health check
  app.get("/api/health", (_req, res) => {
    return res.status(200).json({
      success: true,
      status: "ok",
      timestamp: new Date().toISOString(),
    });
  });

  // Preserve all existing backend API routes
  app.use("/api/admin", adminRouter);
  app.use("/api/media", mediaRouter);
  app.use("/api/text", textMachineRouter);
  app.use("/api/reviews", reviewsMachineRouter);
  app.use("/api/views", viewsRouter);
  app.use("/demandeavis", demandeAvisRouter);

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        watch: {
          ignored: [
            "**/server/media.json",
            "**/server/text.json",
            "**/server/reviews.json",
            "**/server/demandesavis.json",
            "**/server/views.json",
            "**/server/homepage.json",
            "**/server/system/projects/**",
          ],
        },
      },
      appType: "spa",
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, "dist");
    const indexPath = path.join(distPath, "index.html");

    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
    }

    app.get(/.*/, (req, res, next) => {
      if (req.path.startsWith("/api/")) {
        return res.status(404).json({ success: false, message: "Endpoint not found" });
      }
      if (fs.existsSync(indexPath)) {
        return res.sendFile(indexPath, (err) => {
          if (err && !res.headersSent) {
            next(err);
          }
        });
      }
      return res.status(404).send("Frontend build not found. Run npm run build first.");
    });
  }

  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error("Express Error:", err);
    if (res.headersSent) return next(err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Mira Rénov server listening on http://localhost:${PORT} (${isProduction ? "production" : "development"})`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
