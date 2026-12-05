import User from "../model/userSchema.js";
import { normalizeEmail } from "../utility/validation.js";

const otpVerification = async (req, res, next) => {
  const { email, otp } = req.body || {};
  try {
    const normalizedEmail = normalizeEmail(email);
    const otpString =
      typeof otp === "string" || typeof otp === "number"
        ? otp.toString().trim()
        : "";

    if (!normalizedEmail || !otpString) {
      return res
        .status(400)
        .json({ success: false, message: "Email and OTP are required!" });
    }

    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res
        .status(400)
        .json({ success: false, message: "You are not a Registered User!" });
    }

    if (user.status === "blocked") {
      return res.status(403).json({
        success: false,
        message: "Your account has been suspended by the administrator.",
      });
    }

    if (!user.otp || !user.otpExpireAt) {
      return res.status(400).json({
        success: false,
        message: "No OTP found. Please request a new one.",
      });
    }

    if (new Date() > user.otpExpireAt) {
      return res.status(400).json({
        success: false,
        message: "Invalid or Expired OTP! Please try again.",
      });
    }

    const storedOtpHash = user.otp;
    const isOtpValid = await user.compareOtp(otpString);

    if (!isOtpValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid or Expired OTP! Please try again.",
      });
    }

    // Atomically consume the OTP so concurrent requests cannot reuse it
    const consumedUser = await User.findOneAndUpdate(
      {
        _id: user._id,
        otp: storedOtpHash,
        otpExpireAt: { $gt: new Date() },
      },
      {
        $set: {
          otp: null,
          otpExpireAt: null,
          isVerified: true,
        },
      },
      { new: true }
    );

    if (!consumedUser) {
      return res.status(400).json({
        success: false,
        message: "OTP has already been used or expired. Please request a new one.",
      });
    }

    req.user = consumedUser;
    next();
  } catch (error) {
    console.error("OTP Verification Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error. Please try again later.",
    });
  }
};

export default otpVerification;
