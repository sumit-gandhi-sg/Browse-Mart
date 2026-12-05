import User from "../model/userSchema.js";
import jwt from "jsonwebtoken";

const userAuthentication = async (req, res, next) => {
  const authHeader = req?.headers?.authorization;
  const token = (authHeader && authHeader.split(" ")[1]) || "";
  try {
    if (!token) {
      return res
        .status(401)
        .json({ success: false, message: "Access denied. No token provided." });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);

    if (!decoded || !decoded.userId) {
      return res
        .status(401)
        .json({ success: false, message: "Access denied. Invalid token." });
    }

    // Reject single-purpose tokens (e.g., passkey_step_up, password_reset, oauth_state)
    if (decoded.purpose && decoded.purpose !== "session") {
      return res
        .status(401)
        .json({ success: false, message: "Access denied. Invalid token type." });
    }

    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    if (
      typeof decoded.tokenVersion === "number" &&
      decoded.tokenVersion !== (user.tokenVersion ?? 0)
    ) {
      return res
        .status(401)
        .json({ success: false, message: "Session expired. Please log in again." });
    }

    if (user.status === "blocked") {
      return res.status(403).json({
        success: false,
        message: "Your account has been suspended by the administrator.",
      });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err?.name === "TokenExpiredError") {
      return res.status(401).json({ success: false, message: "Token expired" });
    }
    if (err?.name === "JsonWebTokenError") {
      return res
        .status(401)
        .json({ success: false, message: "Access denied. Invalid token." });
    }
    console.error("Authentication middleware error:", err?.message);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

export default userAuthentication;
