import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: false, default: null },
    googleId: { type: String, default: null },
    hasPassword: { type: Boolean, default: true }, // false for Google-only accounts
    TandC: { type: Boolean },
    userType: {
      type: String,
      enum: ["consumer", "seller", "admin"],
      default: "consumer",
    },
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: "SellerUser" },
    phoneNumber: { type: String },
    address: { type: String },
    profilePic: { type: String },
    cart: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        quantity: { type: Number, default: 1 },
        _id: false,
      },
    ],
    wishlist: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        _id: false,
      },
    ],
    order: [
      {
        orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
        _id: false,
      },
    ],
    shippingAddress: {
      addressLine1: { type: String },
      addressLine2: { type: String },
      state: { type: String },
      city: { type: String },
      pinCode: { type: String },
      country: { type: String },
      _id: false,
    },
    otp: { type: String, default: null },
    otpExpireAt: { type: Date },
    isVerified: { type: Boolean, default: false },
    recovery_email_verified_at: { type: Date, default: null },
    tokenVersion: { type: Number, default: 0 },
    resetTokenJti: { type: String, default: null },
    status: {
      type: String,
      enum: ["active", "blocked"],
      default: "active",
    },
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  const user = this;
  // Skip hashing if password wasn't changed OR if no password is set (Google user)
  if (!user.isModified("password") || !user.password) {
    return next();
  }
  try {
    const salt = await bcrypt.genSalt(10);
    const hashPassword = await bcrypt.hash(user.password, salt);
    user.password = hashPassword;
    next();
  } catch (err) {
    next(err);
  }
});

userSchema.methods.generateToken = function () {
  const token = jwt.sign(
    {
      userId: this._id.toString(),
      email: this.email,
      name: this.name,
      tokenVersion: this.tokenVersion ?? 0,
    },
    process.env.JWT_SECRET_KEY,
    { expiresIn: "1w" }
  );
  return token;
};
userSchema.methods.passwordCompare = async function (plainPassword) {
  const user = this;
  if (!user.password || typeof plainPassword !== "string" || !plainPassword) {
    return false;
  }
  return await bcrypt.compare(plainPassword, user.password);
};
userSchema.methods.compareOtp = async function (plainOtp) {
  const user = this;
  if (!user.otp || plainOtp === null || plainOtp === undefined) {
    return false;
  }
  return await bcrypt.compare(plainOtp.toString().trim(), user.otp);
};

const User = mongoose.model("User", userSchema);
export default User;
