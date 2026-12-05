import sendOtpEmail from "../../services/otpService.js";
import User from "../../model/userSchema.js";
import { normalizeEmail } from "../../utility/validation.js";

const login = async (req, res) => {
  const { email, password } = req.body || {};
  try {
    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail || typeof password !== "string" || !password) {
      return res
        .status(400)
        .json({ success: false, message: "All fields are required" });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (!existingUser) {
      return res
        .status(404)
        .json({ success: false, message: "User Not Found" });
    }

    if (existingUser.status === "blocked") {
      return res.status(403).json({
        success: false,
        message: "Your account has been suspended by the administrator.",
      });
    }

    if (!existingUser.password || existingUser.hasPassword === false) {
      return res.status(400).json({
        success: false,
        message:
          "This account uses Google Sign-In or Passkey. Please log in with that method, or set a password from your Profile settings.",
      });
    }

    const validPassword = await existingUser.passwordCompare(password);
    if (!validPassword) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid Credentials" });
    }

    if (!existingUser.isVerified) {
      const hashedOtp = await sendOtpEmail(
        existingUser.email,
        "Your Registration OTP"
      );

      if (!hashedOtp) {
        return res.status(500).json({
          success: false,
          message: "Failed to send OTP. Please try again.",
        });
      }

      existingUser.otp = hashedOtp;
      existingUser.otpExpireAt = new Date(Date.now() + 10 * 60 * 1000);
      await existingUser.save();

      return res.status(403).json({
        success: false,
        message: "Email not verified. OTP sent to your email!",
        requiresVerification: true,
        email: existingUser.email,
      });
    }

    return res.status(200).json({
      success: true,
      message: "User logged in successfully",
      AuthToken: existingUser.generateToken(),
    });
  } catch (err) {
    console.error("Login Error:", err);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export default login;
