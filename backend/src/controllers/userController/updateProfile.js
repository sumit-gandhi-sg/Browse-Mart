import User from "../../model/userSchema.js";
import { normalizeEmail } from "../../utility/validation.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const updateProfile = async (req, res) => {
  try {
    const { email, name, phoneNumber, address } = req?.body || {};
    const foundedUser = req?.user;

    if (email !== undefined) {
      const normalizedEmail = normalizeEmail(email);
      if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
        return res
          .status(400)
          .json({ success: false, message: "Please provide a valid email." });
      }

      if (normalizedEmail !== foundedUser.email) {
        const emailExist = await User.findOne({ email: normalizedEmail });
        if (
          emailExist &&
          emailExist._id.toString() !== foundedUser._id.toString()
        ) {
          return res
            .status(400)
            .json({ success: false, message: "Email already exists" });
        }
        foundedUser.email = normalizedEmail;
        foundedUser.isVerified = false;
        foundedUser.recovery_email_verified_at = null;
      }
    }

    if (typeof name === "string" && name.trim()) {
      foundedUser.name = name.trim();
    }

    if (typeof phoneNumber === "string" || typeof phoneNumber === "number") {
      const phoneStr = phoneNumber.toString().trim();
      if (phoneStr) {
        foundedUser.phoneNumber = phoneStr;
      }
    }

    if (typeof address === "string") {
      foundedUser.address = address.trim();
    }

    await foundedUser.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      updatedUser: {
        id: foundedUser._id,
        name: foundedUser.name,
        email: foundedUser.email,
        phoneNumber: foundedUser.phoneNumber,
        address: foundedUser.address,
        userType: foundedUser.userType,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(400)
        .json({ success: false, message: "Email already exists" });
    }
    console.error("UpdateProfile Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

export default updateProfile;
