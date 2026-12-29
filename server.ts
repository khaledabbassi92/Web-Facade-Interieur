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

const adminRouter = require("./server/system/admin.js");
const mediaRouter = require("./server/system/media.js");
const textMachineRouter = require("./server/system/textmachine.js");
const reviewsMachineRouter = require("./server/system/reviewsmachine.js");
const viewsRouter = require("./server/system/views.js");
const demandeAvisRouter = require("./server/system/demandeavis.js");

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

function buildExplicitAllowedOrigins(): Set<string> {
  const origins = new Set<string>();
  const rawList = [process.env.APP_URL, process.env.ALLOWED_ORIGINS].filter(Boolean).join(",");
  for (const entry of rawList.split(",")) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
    try {
      origins.add(new URL(trimmed).origin);
    } catch {
      // Ignore malformed origin entries
    }
  }
  return origins;
}

async function createServer() {
  const app = express();
  const explicitAllowedOrigins = buildExplicitAllowedOrigins();

  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  // Lightweight, iframe-safe security headers
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    next();
  });

  const projectsDirectory = path.join(__dirname, "server", "system", "projects");
  if (!fs.existsSync(projectsDirectory)) {
    fs.mkdirSync(projectsDirectory, { recursive: true });
  }

  // Restrict cross-origin requests to same-host or explicitly configured origins
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    const hostHeader = (req.get("x-forwarded-host") || req.get("host") || "").split(",")[0].trim();

    return cors({
      origin: (requestOrigin, callback) => {
        if (!requestOrigin) return callback(null, true);
        if (explicitAllowedOrigins.has(requestOrigin)) return callback(null, true);
        try {
          const parsed = new URL(requestOrigin);
          if (hostHeader && parsed.host === hostHeader) {
            return callback(null, true);
          }
          if (!isProduction && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")) {
            return callback(null, true);
          }
        } catch {
          return callback(null, false);
        }
        return callback(null, false);
      },
      credentials: Boolean(origin),
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "Accept", "X-Requested-With"],
    })(req, res, next);
  });

  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));

  // Health check
  app.get("/api/health", (_req, res) => {
    return res.status(200).json({
      success: true,
      status: "ok",
      timestamp: new Date().toISOString(),
    });
  });

  // Backend API routes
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
    if (res.headersSent) return next(err);

    const errObj = err as { code?: string; status?: number; statusCode?: number; type?: string; message?: string };

    if (errObj?.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        success: false,
        message: "Fichier trop volumineux (maximum 25 Mo par fichier).",
      });
    }
    if (errObj?.code === "LIMIT_FILE_COUNT") {
      return res.status(400).json({
        success: false,
        message: "Trop de fichiers sélectionnés (maximum 15 par envoi).",
      });
    }
    if (errObj?.type === "entity.too.large") {
      return res.status(413).json({
        success: false,
        message: "Requête trop volumineuse.",
      });
    }
    if (errObj?.statusCode === 400 || errObj?.status === 400) {
      return res.status(400).json({
        success: false,
        message: errObj.message || "Requête invalide.",
      });
    }

    console.error("Express Error:", errObj?.message || err);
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
