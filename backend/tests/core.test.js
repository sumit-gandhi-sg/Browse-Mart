import "../src/config/nodeCompat.js";
import test from "node:test";
import assert from "node:assert";
import jwt from "jsonwebtoken";
import {
  escapeRegex,
  parsePagination,
  isValidObjectId,
  escapeHtml,
  normalizeEmail,
} from "../src/utility/validation.js";
import resetPassword from "../src/controllers/authController/resetPassword.js";
import userAuthentication from "../src/middleware/userAuthentication.js";
import { checkHttpsRequirement } from "../src/config/webauthnConfig.js";
import app from "../src/app.js";

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

test("Express app imports and mounts routes cleanly", () => {
  assert.ok(app, "Express app should be defined");
  assert.strictEqual(typeof app.use, "function");
});

test("escapeRegex escapes regex metacharacters", () => {
  assert.strictEqual(escapeRegex("a+b.*(c)?[d]"), "a\\+b\\.\\*\\(c\\)\\?\\[d\\]");
  assert.strictEqual(escapeRegex(null), "");
});

test("parsePagination clamps invalid or oversized page/limit", () => {
  assert.deepStrictEqual(parsePagination("-5", "999", 10, 100), {
    page: 1,
    limit: 100,
    skip: 0,
  });
  assert.deepStrictEqual(parsePagination("3", "20", 10, 100), {
    page: 3,
    limit: 20,
    skip: 40,
  });
});

test("isValidObjectId validates 24-hex ObjectIds", () => {
  assert.strictEqual(isValidObjectId("507f1f77bcf86cd799439011"), true);
  assert.strictEqual(isValidObjectId("not-an-object-id"), false);
  assert.strictEqual(isValidObjectId(12345), false);
});

test("escapeHtml encodes HTML metacharacters", () => {
  assert.strictEqual(
    escapeHtml('<script>"test" & \'xss\'</script>'),
    "&lt;script&gt;&quot;test&quot; &amp; &#39;xss&#39;&lt;/script&gt;"
  );
  assert.strictEqual(escapeHtml(undefined), "");
});

test("normalizeEmail trims and lowercases strings", () => {
  assert.strictEqual(normalizeEmail("  User@Example.COM "), "user@example.com");
  assert.strictEqual(normalizeEmail("   "), null);
  assert.strictEqual(normalizeEmail({ $ne: "" }), null);
});

test("resetPassword rejects JWTs missing password_reset purpose", async () => {
  const origSecret = process.env.JWT_SECRET_KEY;
  process.env.JWT_SECRET_KEY = "test-secret-key-for-unit-tests";
  try {
    const nonResetToken = jwt.sign(
      { email: "user@example.com", purpose: "session", isOtpVerified: true },
      process.env.JWT_SECRET_KEY,
      { expiresIn: "10m" }
    );
    const req = {
      body: { resetToken: nonResetToken, newPassword: "Password@123" },
    };
    const res = createMockRes();
    await resetPassword(req, res);
    assert.strictEqual(res.statusCode, 401);
    assert.strictEqual(res.body?.success, false);
  } finally {
    if (origSecret === undefined) {
      delete process.env.JWT_SECRET_KEY;
    } else {
      process.env.JWT_SECRET_KEY = origSecret;
    }
  }
});

test("userAuthentication rejects non-session JWTs such as password_reset tokens", async () => {
  const origSecret = process.env.JWT_SECRET_KEY;
  process.env.JWT_SECRET_KEY = "test-secret-key-for-unit-tests";
  try {
    const resetToken = jwt.sign(
      { userId: "507f1f77bcf86cd799439011", purpose: "password_reset" },
      process.env.JWT_SECRET_KEY,
      { expiresIn: "10m" }
    );
    const req = {
      headers: { authorization: `Bearer ${resetToken}` },
    };
    const res = createMockRes();
    let nextCalled = false;
    await userAuthentication(req, res, () => {
      nextCalled = true;
    });
    assert.strictEqual(nextCalled, false);
    assert.strictEqual(res.statusCode, 401);
    assert.strictEqual(res.body?.success, false);
  } finally {
    if (origSecret === undefined) {
      delete process.env.JWT_SECRET_KEY;
    } else {
      process.env.JWT_SECRET_KEY = origSecret;
    }
  }
});

test("checkHttpsRequirement enforces HTTPS in production except localhost", () => {
  const origNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    assert.strictEqual(
      checkHttpsRequirement({ hostname: "localhost", secure: false, headers: {} }),
      true
    );
    assert.strictEqual(
      checkHttpsRequirement({
        hostname: "api.browsemart.com",
        secure: false,
        headers: { "x-forwarded-proto": "http" },
      }),
      false
    );
    assert.strictEqual(
      checkHttpsRequirement({
        hostname: "api.browsemart.com",
        secure: false,
        headers: { "x-forwarded-proto": "https" },
      }),
      true
    );
  } finally {
    if (origNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = origNodeEnv;
    }
  }
});
