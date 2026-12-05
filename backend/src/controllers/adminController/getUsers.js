import User from "../../model/userSchema.js";
import { escapeRegex, parsePagination } from "../../utility/validation.js";

const getUsers = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(
      req.query.page,
      req.query.limit,
      10,
      100
    );

    const query = {};

    if (
      typeof req.query.role === "string" &&
      ["consumer", "seller", "admin"].includes(req.query.role)
    ) {
      query.userType = req.query.role;
    }

    if (typeof req.query.search === "string" && req.query.search.trim()) {
      const safeSearch = escapeRegex(req.query.search.trim());
      query.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { email: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const totalUsers = await User.countDocuments(query);
    const users = await User.find(query)
      .select("-password -otp -otpExpireAt")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit);

    return res.status(200).json({
      success: true,
      users,
      totalPages: Math.ceil(totalUsers / limit) || 1,
      currentPage: page,
      totalUsers,
    });
  } catch (error) {
    console.error("GetUsers Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Server error" });
  }
};

export default getUsers;
