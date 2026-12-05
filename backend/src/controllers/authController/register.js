import sendOtpEmail from "../../services/otpService.js";
import User from "../../model/userSchema.js";
import { normalizeEmail } from "../../utility/validation.js";

const register = async (req, res) => {
  const { name, email, password, TandC, confirmPassword, phoneNumber } =
    req.body || {};
  try {
    const normalizedEmail = normalizeEmail(email);
    const trimmedName = typeof name === "string" ? name.trim() : "";
    const phoneStr =
      typeof phoneNumber === "string" || typeof phoneNumber === "number"
        ? phoneNumber.toString().trim()
        : "";

    if (
      !trimmedName ||
      !normalizedEmail ||
      typeof password !== "string" ||
      !password ||
      typeof confirmPassword !== "string" ||
      !confirmPassword ||
      !phoneStr
    ) {
      return res
        .status(400)
        .json({ success: false, message: "All fields are required" });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Both password and confirm password must be same",
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "You're already registered. Try logging in.",
      });
    }

    const newUser = new User({
      name: trimmedName,
      email: normalizedEmail,
      password,
      TandC: Boolean(TandC),
      phoneNumber: phoneStr,
    });
    await newUser.save();

    const hashedOtp = await sendOtpEmail(
      normalizedEmail,
      "Verify Your Registration OTP"
    );
    const otpExpireAt = new Date(Date.now() + 10 * 60 * 1000);

    if (!hashedOtp) {
      await User.deleteOne({ _id: newUser._id });
      return res.status(500).json({
        success: false,
        message: "Failed to send OTP. Please try again later.",
      });
    }

    newUser.otp = hashedOtp;
    newUser.otpExpireAt = otpExpireAt;
    await newUser.save();

    return res.status(200).json({
      success: true,
      message:
        "Your OTP has been sent! Kindly check your inbox or spam folder.",
      email: normalizedEmail,
    });
  } catch (error) {
    if (error.code === 11000) {
      const field = Object.keys(error?.keyPattern || {})[0] || "email";
      const value = error?.keyValue?.[field] || "";
      return res.status(400).json({
        success: false,
        message: `${field} ${value} already exists.`,
      });
    }
    console.error("Register Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error. Please try again later.",
    });
  }
};

export default register;
