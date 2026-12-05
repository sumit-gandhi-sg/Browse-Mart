import dotenv from "dotenv";
dotenv.config();

export const cleanRpID = (rpId) => {
  if (!rpId) return "localhost";
  return rpId
    .trim()
    .replace(/^https?:\/\//i, "")
    .split("/")[0]
    .split(":")[0]
    .toLowerCase();
};

export const RP_NAME = process.env.RP_NAME || "BrowseMart";

const getAllowedOrigins = () => {
  const configured = [
    process.env.EXPECTED_ORIGIN,
    ...(process.env.CORS_ORIGIN_URL || "").split(","),
    "https://browsemart.vercel.app",
    "http://localhost:5173",
  ]
    .map((o) => (o ? o.trim().replace(/\/$/, "") : ""))
    .filter((o) => o && o !== "*");

  return Array.from(new Set(configured));
};

const isOriginAllowed = (originStr) => {
  if (!originStr) return false;
  const clean = originStr.trim().replace(/\/$/, "");
  const allowed = getAllowedOrigins();
  if (allowed.includes(clean)) return true;

  try {
    const parsed = new URL(clean);
    if (
      process.env.NODE_ENV !== "production" &&
      (parsed.hostname === "localhost" ||
        parsed.hostname === "127.0.0.1" ||
        parsed.hostname.endsWith(".devtunnels.ms"))
    ) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
};

/**
 * Resolves the RP_ID using env or a validated client origin.
 */
export const getRpID = (req) => {
  if (
    process.env.RP_ID &&
    process.env.RP_ID.trim().toLowerCase() !== "localhost"
  ) {
    return cleanRpID(process.env.RP_ID);
  }

  const clientOrigin = req?.headers?.origin || req?.headers?.referer;
  if (clientOrigin) {
    try {
      const parsed = new URL(clientOrigin);
      const originOnly = `${parsed.protocol}//${parsed.host}`;
      if (
        isOriginAllowed(originOnly) &&
        parsed.hostname &&
        parsed.hostname !== "localhost" &&
        parsed.hostname !== "127.0.0.1"
      ) {
        return cleanRpID(parsed.hostname);
      }
    } catch {
      // ignore invalid URL
    }
  }

  return cleanRpID(process.env.RP_ID || "localhost");
};

/**
 * Resolves the expected origin using env or an allowlisted client Origin header.
 */
export const getExpectedOrigin = (req) => {
  if (process.env.EXPECTED_ORIGIN) {
    return process.env.EXPECTED_ORIGIN.trim().replace(/\/$/, "");
  }

  const clientOrigin = req?.headers?.origin;
  if (clientOrigin && isOriginAllowed(clientOrigin)) {
    return clientOrigin.trim().replace(/\/$/, "");
  }

  const firstConfigured = getAllowedOrigins()[0];
  return firstConfigured || "http://localhost:5173";
};

export const RP_ID = cleanRpID(process.env.RP_ID || "localhost");
export const EXPECTED_ORIGIN =
  process.env.EXPECTED_ORIGIN?.trim().replace(/\/$/, "") ||
  getAllowedOrigins()[0] ||
  "http://localhost:5173";

export const RECOVERY_COOLING_OFF_HOURS =
  Number(process.env.RECOVERY_COOLING_OFF_HOURS) || 24;

export const checkHttpsRequirement = (req) => {
  if (process.env.NODE_ENV !== "production") {
    return true;
  }

  const rawHost = (req.hostname || req.headers?.host || "").split(":")[0].toLowerCase();
  if (rawHost === "localhost" || rawHost === "127.0.0.1") {
    return true;
  }

  const forwardedProto = req.headers?.["x-forwarded-proto"];
  const firstProto =
    typeof forwardedProto === "string"
      ? forwardedProto.split(",")[0].trim().toLowerCase()
      : "";

  return Boolean(req.secure || firstProto === "https");
};
