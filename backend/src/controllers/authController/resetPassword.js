import sendEmail from "../../services/emailService.js";
import User from "../../model/userSchema.js";
import jwt from "jsonwebtoken";
import { escapeHtml } from "../../utility/validation.js";

const resetPassword = async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body || {};

    if (
      typeof resetToken !== "string" ||
      !resetToken ||
      typeof newPassword !== "string" ||
      !newPassword
    ) {
      return res.status(400).json({
        success: false,
        message: "Token and new password are required!",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long.",
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(resetToken, process.env.JWT_SECRET_KEY);
    } catch (jwtErr) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired reset token!",
      });
    }

    if (
      !decoded ||
      decoded.purpose !== "password_reset" ||
      decoded.isOtpVerified !== true ||
      !decoded.email
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid password reset token!",
      });
    }

    const user = await User.findOne({ email: decoded.email.toLowerCase().trim() });

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "You are not a Registered User!" });
    }

    if (user.status === "blocked") {
      return res.status(403).json({
        success: false,
        message: "Your account has been suspended by the administrator.",
      });
    }

    if (decoded.jti && user.resetTokenJti !== decoded.jti) {
      return res.status(401).json({
        success: false,
        message: "This password reset token has already been used or invalidated.",
      });
    }

    user.password = newPassword;
    user.hasPassword = true;
    user.otp = null;
    user.otpExpireAt = null;
    user.resetTokenJti = null;
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    await user.save();

    const safeName = escapeHtml(user.name || user.email);
    const htmlContent = `
        <div style="font-family: Arial, sans-serif; text-align: center; background-color: #f4f4f4; padding: 20px;">
          <div style="max-width: 600px; margin: auto; background: #ffffff; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);">
            <h2 style="background: #007bff; color: #ffffff; padding: 15px; border-radius: 8px 8px 0 0;">Password Reset Successful</h2>
            <p>Hello <strong>${safeName}</strong>,</p>
            <p>Your password has been successfully changed.</p>
            <p>If you did not make this request, please contact our support team immediately.</p>
            <a href="https://browsemart.vercel.app/login" style="display: inline-block; padding: 10px 20px; background-color: #007bff; color: #ffffff; text-decoration: none; border-radius: 5px; font-size: 16px; margin-top: 20px;">Login to Your Account</a>
            <p style="margin-top: 20px; font-size: 14px; color: #666;">Thank you,<br> The BrowseMart Team</p>
          </div>
        </div>
      `;
    await sendEmail(user.email, "Your Password Has Been Changed", htmlContent);

    return res.status(200).json({
      success: true,
      message:
        "Password reset successful! You can now log in with your new password.",
    });
  } catch (error) {
    console.error("Password Reset Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Error resetting password" });
  }
};

export default resetPassword;
