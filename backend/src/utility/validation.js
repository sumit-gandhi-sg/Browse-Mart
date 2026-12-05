import mongoose from "mongoose";

/**
 * Escapes special regex characters from user-supplied search strings.
 */
export const escapeRegex = (value) => {
  if (typeof value !== "string") return "";
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

/**
 * Safely parses page and limit query/body parameters.
 */
export const parsePagination = (
  rawPage = 1,
  rawLimit = 10,
  defaultLimit = 10,
  maxLimit = 100
) => {
  const pageNum = Number.parseInt(rawPage, 10);
  const limitNum = Number.parseInt(rawLimit, 10);
  const page = Number.isFinite(pageNum) && pageNum >= 1 ? pageNum : 1;
  const limit =
    Number.isFinite(limitNum) && limitNum >= 1
      ? Math.min(limitNum, maxLimit)
      : defaultLimit;
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

/**
 * Checks if value is a valid 24-char MongoDB ObjectId string.
 */
export const isValidObjectId = (id) =>
  typeof id === "string" && mongoose.Types.ObjectId.isValid(id);

/**
 * Escapes HTML special characters for safe email/HTML interpolation.
 */
export const escapeHtml = (value) => {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

/**
 * Validates that email is a string and returns trimmed lowercase email, or null.
 */
export const normalizeEmail = (email) => {
  if (typeof email !== "string") return null;
  const trimmed = email.trim().toLowerCase();
  return trimmed || null;
};
