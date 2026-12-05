import jwt from "jsonwebtoken";
import { google } from "googleapis";
import User from "../../model/userSchema.js";

/**
 * POST /api/auth/google/callback
 * Creates a FRESH oauth2Client per request to avoid shared-state
 * issues on Vercel serverless cold starts.
 */
const googleCallback = async (req, res) => {
  const { code, state } = req.body || {};

  if (!code || typeof code !== "string") {
    return res
      .status(400)
      .json({ success: false, message: "Authorization code is required." });
  }

  if (!state || typeof state !== "string") {
    return res
      .status(400)
      .json({ success: false, message: "OAuth state parameter is required." });
  }

  try {
    const decodedState = jwt.verify(state, process.env.JWT_SECRET_KEY);
    if (decodedState?.purpose !== "oauth_state") {
      return res
        .status(400)
        .json({ success: false, message: "Invalid OAuth state." });
    }
  } catch {
    return res
      .status(400)
      .json({ success: false, message: "Invalid or expired OAuth state." });
  }

  try {
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_CALLBACK_URL
    );

    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
    const { data: googleUser } = await oauth2.userinfo.get();

    const { id: googleId, email, name, picture, verified_email } = googleUser;

    if (!email || verified_email === false) {
      return res.status(400).json({
        success: false,
        message: "Verified email is required from Google.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    let user = await User.findOne({ email: normalizedEmail });

    if (user) {
      if (user.status === "blocked") {
        return res.status(403).json({
          success: false,
          message: "Your account has been suspended by the administrator.",
        });
      }

      let modified = false;
      if (!user.googleId) {
        user.googleId = googleId;
        modified = true;
      }
      if (!user.isVerified) {
        user.isVerified = true;
        modified = true;
      }
      if (modified) {
        await user.save();
      }
    } else {
      user = new User({
        name: name || normalizedEmail.split("@")[0],
        email: normalizedEmail,
        googleId,
        profilePic: picture || null,
        isVerified: true,
        hasPassword: false,
        TandC: true,
      });
      await user.save();
    }

    const authToken = user.generateToken();
    return res.status(200).json({
      success: true,
      message: "Google login successful.",
      AuthToken: authToken,
    });
  } catch (error) {
    console.error("Google Callback Error:", error);

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Google authentication failed. Please try again.",
    });
  }
};

export default googleCallback;
