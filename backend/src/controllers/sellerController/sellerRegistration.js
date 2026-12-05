import SellerUser from "../../model/sellerUserSchema.js";
import User from "../../model/userSchema.js";
import { normalizeEmail } from "../../utility/validation.js";

const sellerRegistration = async (req, res) => {
  let savedSellerId = null;
  try {
    const activeUser = req?.user;
    if (!activeUser) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    if (activeUser.userType === "admin") {
      return res.status(403).json({
        success: false,
        message: "Administrator accounts cannot be converted to seller accounts.",
      });
    }

    const body = req.body || {};
    const businessName =
      typeof body.businessName === "string" ? body.businessName.trim() : "";
    const panNumber =
      typeof body.panNumber === "string" ? body.panNumber.trim() : "";
    const gstNumber =
      typeof body.gstNumber === "string" ? body.gstNumber.trim() : "";
    const phoneNumber =
      typeof body.phoneNumber === "string" || typeof body.phoneNumber === "number"
        ? body.phoneNumber.toString().trim()
        : "";
    const normalizedEmail = normalizeEmail(body.emailAddress);

    if (!businessName || !panNumber || !gstNumber || !phoneNumber) {
      return res.status(400).json({
        success: false,
        message:
          "Business name, PAN number, GST number, and phone number are required.",
      });
    }

    const duplicateChecks = [{ userId: activeUser._id }];
    if (normalizedEmail) {
      duplicateChecks.push({ emailAddress: normalizedEmail });
    }

    const isExistingSeller = await SellerUser.findOne({ $or: duplicateChecks });
    if (isExistingSeller) {
      return res.status(400).json({
        success: false,
        message: "Seller with this user ID or email address already exists.",
      });
    }

    const resolvedWebsite = body.website_url || body.websiteUrl || "";
    const rawSocialLinks = body.social_media_links ?? body.socialMediaLinks;
    const resolvedSocialLinks = Array.isArray(rawSocialLinks)
      ? rawSocialLinks
      : typeof rawSocialLinks === "string" && rawSocialLinks.trim()
        ? rawSocialLinks
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

    const newSeller = new SellerUser({
      userId: activeUser._id,
      businessName,
      panNumber,
      gstNumber,
      phoneNumber,
      ...(normalizedEmail ? { emailAddress: normalizedEmail } : {}),
      addressLine1: body.addressLine1,
      city: body.city,
      state: body.state,
      pinCode: body.pinCode,
      country: body.country,
      businessType: body.businessType,
      website_url: resolvedWebsite,
      logo: body.logo,
      companyRegistrationNumber: body.companyRegistrationNumber,
      tradeLicenseNumber: body.tradeLicenseNumber,
      bankAccountNumber: body.bankAccountNumber,
      bankName: body.bankName,
      ifscCode: body.ifscCode,
      social_media_links: resolvedSocialLinks,
    });

    const savedSeller = await newSeller.save();
    savedSellerId = savedSeller._id;

    const updatedUser = await User.findByIdAndUpdate(
      activeUser._id,
      {
        sellerId: savedSeller._id,
        userType: "seller",
      },
      { new: true }
    );

    if (!updatedUser) {
      await SellerUser.deleteOne({ _id: savedSeller._id });
      return res.status(404).json({
        success: false,
        message: "User account not found.",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Seller created successfully",
      seller: savedSeller,
      userType: updatedUser.userType,
      sellerId: updatedUser.sellerId,
    });
  } catch (error) {
    if (savedSellerId) {
      await SellerUser.deleteOne({ _id: savedSellerId }).catch(() => {});
    }
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Seller with this user ID or email address already exists.",
      });
    }
    console.error("Seller Registration Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

export default sellerRegistration;
