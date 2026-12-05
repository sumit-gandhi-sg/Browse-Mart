import crypto from "crypto";
import jwt from "jsonwebtoken";
import { google } from "googleapis";

/**
 * GET /api/auth/google
 * Creates a fresh oauth2Client per request and returns the Google OAuth URL with signed state.
 */
const googleAuth = (req, res) => {
  try {
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_CALLBACK_URL
    );

    const scopes = [
      "https://www.googleapis.com/auth/userinfo.profile",
      "https://www.googleapis.com/auth/userinfo.email",
    ];

    const state = jwt.sign(
      { purpose: "oauth_state", nonce: crypto.randomUUID() },
      process.env.JWT_SECRET_KEY,
      { expiresIn: "10m" }
    );

    const authUrl = oauth2Client.generateAuthUrl({
      access_type: "offline",
      scope: scopes,
      prompt: "select_account",
      state,
    });

    return res.status(200).json({ success: true, url: authUrl });
  } catch (error) {
    console.error("Google Auth URL Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to generate Google login URL" });
  }
};

export default googleAuth;
