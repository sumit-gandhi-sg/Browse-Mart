import express from "express";
import rateLimit from "express-rate-limit";
const router = express.Router();

import register from "../controllers/authController/register.js";
import login from "../controllers/authController/login.js";
import forgetPassword from "../controllers/authController/forgetPassword.js";
import verifyOtp from "../controllers/authController/verifyOtp.js";
import resetPassword from "../controllers/authController/resetPassword.js";
import verifyOTPForRegistration from "../controllers/authController/verifyOTPForRegistration.js";
import resendOtp from "../controllers/authController/resendOtp.js";
import otpVerification from "../middleware/otpVerification.js";
import googleAuth from "../controllers/authController/googleAuth.js";
import googleCallback from "../controllers/authController/googleCallback.js";

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later.",
  },
});

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many OTP requests. Please try again later.",
  },
});

router.route("/register").post(authLimiter, register);
router
  .route("/email-verification")
  .post(otpLimiter, otpVerification, verifyOTPForRegistration);
router.route("/login").post(authLimiter, login);
router.route("/resend-otp").post(otpLimiter, resendOtp);
router.route("/forget-password").post(otpLimiter, forgetPassword);
router.route("/verify-otp").post(otpLimiter, otpVerification, verifyOtp);
router.route("/set-password").post(authLimiter, resetPassword);
router.route("/google").get(authLimiter, googleAuth);
router.route("/google/callback").post(authLimiter, googleCallback);

export default router;
