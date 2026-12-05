import "./config/nodeCompat.js";
import express from "express";
import bodyParser from "body-parser";
import cors from "cors";
import connectDB from "./config/db-connect.js";

import productRoutes from "./routes/productRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import sellerRoutes from "./routes/sellerRoutes.js";
import authRoutes from "./routes/authRoute.js";
import adminRoutes from "./routes/adminRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import newsletterRoutes from "./routes/newsletterRoutes.js";
import webauthnRoutes from "./routes/webauthnRoutes.js";

const app = express();
app.set("trust proxy", 1);

const rawOrigins = process.env.CORS_ORIGIN_URL || "";
const allowedOrigins = Array.from(
  new Set([
    ...rawOrigins
      .split(",")
      .map((s) => s.trim().replace(/\/$/, ""))
      .filter((s) => s && s !== "*"),
    "https://browsemart.vercel.app",
    "http://localhost:5173",
  ])
);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const cleanOrigin = origin.replace(/\/$/, "");
    if (allowedOrigins.includes(cleanOrigin)) {
      return callback(null, true);
    }
    if (rawOrigins.trim() === "*" && process.env.NODE_ENV !== "production") {
      return callback(null, true);
    }
    return callback(null, false);
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "x-step-up-token"],
  credentials: true,
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );
  next();
});
app.use(express.urlencoded({ extended: true }));
app.use(bodyParser.json());

// Ensure MongoDB connection is active on serverless cold/warm starts
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(503).json({
      success: false,
      message: "Database connection unavailable. Please try again later.",
    });
  }
});

app.use("/api/product", productRoutes);
app.use("/api/user", userRoutes);
app.use("/api/order", orderRoutes);
app.use("/api/seller", sellerRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/webauthn", webauthnRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/category", categoryRoutes);
app.use("/api/newsletter", newsletterRoutes);

app.get("/", function (req, res) {
  res.send("Hello, bro");
});

// Global error handler for malformed JSON, Multer upload errors, etc.
app.use((err, req, res, next) => {
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Invalid JSON payload." });
  }
  if (err?.name === "MulterError") {
    return res.status(400).json({ success: false, message: err.message });
  }
  console.error("Unhandled Express error:", err);
  const statusCode = err?.status || 500;
  res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500
        ? "Internal Server Error"
        : err?.message || "Request failed",
  });
});

export default app;
