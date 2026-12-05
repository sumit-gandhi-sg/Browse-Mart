import User from "../../model/userSchema.js";

/**
 * POST /api/user/set-password
 * Allows passwordless users (Google/Passkey) to set a password.
 */
const setPassword = async (req, res) => {
  try {
    const { newPassword, confirmPassword } = req.body || {};
    const userId = req.user?._id;

    if (
      typeof newPassword !== "string" ||
      !newPassword ||
      typeof confirmPassword !== "string" ||
      !confirmPassword
    ) {
      return res.status(400).json({
        success: false,
        message: "Both password fields are required.",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long.",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match.",
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found." });
    }

    // Prevent bypassing currentPassword check if user already has a password
    if (user.password && user.hasPassword !== false) {
      return res.status(403).json({
        success: false,
        message: "A password is already set on this account. Use 'Change Password' instead.",
      });
    }

    user.password = newPassword;
    user.hasPassword = true;
    await user.save();

    return res.status(200).json({
      success: true,
      message:
        "Password set successfully! You can now log in with email & password.",
      hasPassword: true,
    });
  } catch (error) {
    console.error("Set Password Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error. Please try again.",
    });
  }
};

export default setPassword;
