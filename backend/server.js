require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");
const path = require("path");

const connectDB = require("./utils/db");
const escalationJob = require("./utils/escalationJob");
const { autoSeedIfEmpty } = require("./utils/autoSeed");
const { errorHandler } = require("./middleware/errorHandler");
const { isAIEnabled } = require("./utils/aiClassifier");

const app = express();

// ─── Security ────────────────────────────────────────────────────────────────
app.use(helmet());

// CORS — must accept credentials for cookie-based auth.
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);

// Rate limit only the API surface
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many requests, please try again later." },
  })
);

// ─── Parsers ─────────────────────────────────────────────────────────────────
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

// Static — uploaded files
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use("/api/auth", require("./routes/auth"));
app.use("/api/cases", require("./routes/cases"));
app.use("/api/polls", require("./routes/polls"));
app.use("/api/hub", require("./routes/hub"));
app.use("/api/users", require("./routes/users"));
app.use("/api/analytics", require("./routes/analytics"));
app.use("/api/ai", require("./routes/ai"));

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    service: "NeoConnect API",
  });
});

// ─── 404 + error handler (must come last) ────────────────────────────────────
app.use((req, res) => res.status(404).json({ error: "Route not found" }));
app.use(errorHandler);

// ─── Boot ────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

async function start() {
  await connectDB();
  await autoSeedIfEmpty();

  app.listen(PORT, () => {
    console.log(`\n🚀 NeoConnect API running on port ${PORT}`);
    console.log(`📦 Environment: ${process.env.NODE_ENV}`);
    console.log(
      `🤖 AI features: ${isAIEnabled() ? "enabled" : "disabled (set OPENAI_API_KEY to enable)"}`
    );
    escalationJob.start();
    console.log("⏰ Escalation cron job started\n");
  });
}

start().catch((err) => {
  console.error("❌ Failed to start server:", err);
  process.exit(1);
});
