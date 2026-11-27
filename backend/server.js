import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { initDatabase, getDatabase } from "./database/db.js";
import complaintRoutes from "./routes/complaints.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.disable("x-powered-by");

const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((item) => item.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (
        allowedOrigins.includes(origin) ||
        /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin) ||
        /^https?:\/\/.*\.railway\.app$/.test(origin) ||
        /^https?:\/\/.*\.up\.railway\.app$/.test(origin)
      ) {
        return callback(null, true);
      }
      return callback(new Error("Origin not allowed by CORS"));
    }
  })
);

app.use(express.json({ limit: "1mb" }));

app.get("/api/health", async (req, res) => {
  try {
    const db = getDatabase();
    await db.get("SELECT 1 AS ok");

    return res.json({
      success: true,
      service: "Janswar API",
      status: "running",
      database: "connected",
      aiConfigured: Boolean(process.env.AI_API_KEY)
    });
  } catch (error) {
    console.error("Health check error:", error.message);
    return res.status(503).json({
      success: false,
      service: "Janswar API",
      status: "degraded",
      database: "unavailable"
    });
  }
});

app.use("/api/complaints", complaintRoutes);

const frontendPath = path.join(__dirname, "../frontend/dist");
const frontendIndex = path.join(frontendPath, "index.html");

if (fs.existsSync(frontendPath)) {
  app.use(express.static(frontendPath));
}

app.get("*splat", (req, res) => {
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({
      success: false,
      message: "API endpoint not found."
    });
  }

  if (fs.existsSync(frontendIndex)) {
    return res.sendFile(frontendIndex);
  }

  return res.status(200).json({
    success: true,
    message: "Janswar API is running. Start the Vite frontend dev server on port 5173 or build frontend/dist."
  });
});

app.use((err, req, res, next) => {
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON payload."
    });
  }

  if (err?.message === "Origin not allowed by CORS") {
    return res.status(403).json({
      success: false,
      message: "CORS policy blocked this request."
    });
  }

  console.error("Unhandled server error:", err.message);
  return res.status(500).json({
    success: false,
    message: "Internal server error."
  });
});

async function startServer() {
  try {
    await initDatabase();

    app.listen(PORT, () => {
      console.log(`
========================================
        JANSWAR API RUNNING
========================================
Port: ${PORT}
Health: http://localhost:${PORT}/api/health
========================================
      `);
    });
  } catch (error) {
    console.error("Failed to start Janswar:", error);
    process.exit(1);
  }
}

startServer();
