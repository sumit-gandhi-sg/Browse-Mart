import User from "../../model/userSchema.js";
import sendOtpEmail from "../../services/otpService.js";
import { normalizeEmail } from "../../utility/validation.js";

const forgetPassword = async (req, res) => {
  try {
    const normalizedEmail = normalizeEmail(req?.body?.email);
    if (!normalizedEmail) {
      return res
        .status(400)
        .json({ success: false, message: "Valid email is required." });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (!existingUser) {
      return res
        .status(404)
        .json({ success: false, message: "You are not a Registered User!" });
    }

    if (existingUser.status === "blocked") {
      return res.status(403).json({
        success: false,
        message: "Your account has been suspended by the administrator.",
      });
    }

    const otp = await sendOtpEmail(
      existingUser.email,
      "Your OTP for Password Reset"
    );

    if (!otp) {
      return res.status(500).json({
        success: false,
        message: "Unable to send OTP. Please try again shortly.",
      });
    }

    existingUser.otp = otp;
    existingUser.otpExpireAt = new Date(Date.now() + 10 * 60 * 1000);
    await existingUser.save();

    return res.status(200).json({
      success: true,
      message:
        "Your OTP has been sent! Kindly check your inbox or spam folder.",
    });
  } catch (error) {
    console.error("Forget Password Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Error sending email" });
  }
};

export default forgetPassword;
