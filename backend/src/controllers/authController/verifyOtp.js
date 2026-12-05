import jwt from "jsonwebtoken";

const verifyOtp = async (req, res) => {
  try {
    const foundedUser = req?.user;
    if (!foundedUser || !foundedUser.email) {
      return res.status(400).json({
        success: false,
        message: "User verification failed.",
      });
    }

    const resetToken = jwt.sign(
      {
        userId: foundedUser._id.toString(),
        email: foundedUser.email,
        isOtpVerified: true,
        purpose: "password_reset",
      },
      process.env.JWT_SECRET_KEY,
      { expiresIn: "10m" }
    );

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully!",
      resetToken,
    });
  } catch (error) {
    console.error("Verify OTP Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Error verifying OTP" });
  }
};

export default verifyOtp;
