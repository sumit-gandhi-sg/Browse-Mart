import sendOtpEmail from "../../services/otpService.js";
import User from "../../model/userSchema.js";
import { normalizeEmail } from "../../utility/validation.js";

const resendOtp = async (req, res) => {
  const { email, purpose } = req.body || {};

  try {
    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.status === "blocked") {
      return res.status(403).json({
        success: false,
        message: "Your account has been suspended by the administrator.",
      });
    }

    const allowVerified =
      purpose === "password_reset" || purpose === "recovery_email";

    if (user.isVerified && !allowVerified) {
      return res.status(400).json({
        success: false,
        message: "Email is already verified",
      });
    }

    const subject =
      purpose === "password_reset"
        ? "Your OTP for Password Reset"
        : purpose === "recovery_email"
          ? "Verify Your BrowseMart Recovery Email"
          : "Verify Your Registration OTP";

    const hashedOtp = await sendOtpEmail(user.email, subject);

    if (!hashedOtp) {
      return res.status(500).json({
        success: false,
        message: "Failed to send OTP. Please try again later.",
      });
    }

    user.otp = hashedOtp;
    user.otpExpireAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    return res.status(200).json({
      success: true,
      message: "OTP has been resent! Please check your email.",
      email: user.email,
    });
  } catch (error) {
    console.error("Resend OTP Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error. Please try again later.",
    });
  }
};

export default resendOtp;
