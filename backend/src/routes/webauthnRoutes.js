import express from "express";
import jwt from "jsonwebtoken";
import User from "../model/userSchema.js";
import userAuthentication from "../middleware/userAuthentication.js";
import checkUserStatus from "../middleware/checkUserStatus.js";
import otpVerification from "../middleware/otpVerification.js";
import {
  optionsRateLimiter,
  verifyRateLimiter,
  recoveryRateLimiter,
} from "../middleware/webauthnRateLimiter.js";
import {
  generateRegistrationOptionsHandler,
  verifyRegistrationResponseHandler,
  verifyRecoveryEmailHandler,
  generateAuthenticationOptionsHandler,
  verifyAuthenticationResponseHandler,
  getCredentialsHandler,
  renameCredentialHandler,
  deleteCredentialHandler,
  generateReauthOptionsHandler,
  verifyReauthResponseHandler,
  requestRecoveryHandler,
  cancelRecoveryHandler,
  getRecoveryStatusHandler,
  recoveryRegistrationOptionsHandler,
  completeRecoveryHandler,
} from "../controllers/webauthnController/webauthnController.js";

const router = express.Router();

// Optional authentication middleware: populates req.user if valid session token provided
const optionalUserAuth = async (req, res, next) => {
  const authHeader = req?.headers?.authorization;
  const token = (authHeader && authHeader.split(" ")[1]) || "";
  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
    if (decoded?.purpose && decoded.purpose !== "session") {
      return next();
    }
    if (decoded && decoded.userId) {
      const user = await User.findById(decoded.userId);
      if (user) {
        if (user.status === "blocked") {
          return res.status(403).json({
            success: false,
            message: "Your account has been suspended by the administrator.",
          });
        }
        req.user = user;
      }
    }
  } catch {
    // Ignore invalid/expired token for optional auth
  }
  next();
};

// --- Registration Endpoints ---
router.post(
  "/register/options",
  optionsRateLimiter,
  optionalUserAuth,
  generateRegistrationOptionsHandler
);
router.post(
  "/register/verify",
  verifyRateLimiter,
  optionalUserAuth,
  verifyRegistrationResponseHandler
);
router.post(
  "/recovery-email/verify",
  verifyRateLimiter,
  otpVerification,
  verifyRecoveryEmailHandler
);

// --- Authentication Endpoints (Discoverable / Usernameless) ---
router.post(
  "/authenticate/options",
  optionsRateLimiter,
  generateAuthenticationOptionsHandler
);
router.post(
  "/authenticate/verify",
  verifyRateLimiter,
  verifyAuthenticationResponseHandler
);

// --- Step-Up Re-Authentication Endpoints ---
router.post(
  "/reauth/options",
  optionsRateLimiter,
  userAuthentication,
  checkUserStatus,
  generateReauthOptionsHandler
);
router.post(
  "/reauth/verify",
  verifyRateLimiter,
  userAuthentication,
  checkUserStatus,
  verifyReauthResponseHandler
);

// --- Passkey Management Endpoints ---
router.get(
  "/credentials",
  userAuthentication,
  checkUserStatus,
  getCredentialsHandler
);
router.put(
  "/credentials/:id",
  userAuthentication,
  checkUserStatus,
  renameCredentialHandler
);
router.delete(
  "/credentials/:id",
  userAuthentication,
  checkUserStatus,
  deleteCredentialHandler
);

// --- Account Recovery Endpoints ---
router.post("/recovery/request", recoveryRateLimiter, requestRecoveryHandler);
router.post("/recovery/cancel/:cancelToken", cancelRecoveryHandler);
router.get("/recovery/status/:recoveryToken", getRecoveryStatusHandler);
router.post(
  "/recovery/options",
  optionsRateLimiter,
  recoveryRegistrationOptionsHandler
);
router.post(
  "/recovery/complete",
  verifyRateLimiter,
  completeRecoveryHandler
);

export default router;
