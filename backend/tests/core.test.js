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
import submitOrder from "../src/controllers/orderController/submitOrder.js";
import addToCart from "../src/controllers/userController/addToCart.js";
import getCartItems from "../src/controllers/userController/getCartItems.js";
import updateOrderStatus from "../src/controllers/sellerController/updateOrderStatus.js";
import submitReview from "../src/controllers/reviewController/submitReview.js";
import Product from "../src/model/productSchema.js";
import Order from "../src/model/orderSchema.js";
import User from "../src/model/userSchema.js";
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

test("submitOrder handles concurrent last-unit checkout so only one buyer succeeds", async () => {
  const origFind = Product.find;
  const origFindOneAndUpdate = Product.findOneAndUpdate;
  const origFindById = Product.findById;
  const origOrderFind = Order.find;
  const origInsertMany = Order.insertMany;

  let stock = 1;
  const productId = "507f1f77bcf86cd799439011";
  const sellerId = "507f1f77bcf86cd799439012";
  const mockProduct = {
    _id: productId,
    name: "Limited Sneaker",
    sellingPrice: 1200,
    mrpPrice: 1500,
    sellerId,
    get stock() {
      return stock;
    },
  };

  Product.find = async () => [mockProduct];
  Product.findOneAndUpdate = async (filter) => {
    const requested = filter?.stock?.$gte ?? 1;
    if (stock >= requested) {
      stock -= requested;
      return {
        ...mockProduct,
        stock,
        inStock: stock > 0,
      };
    }
    return null;
  };
  Product.findById = () => ({
    select: async () => ({ stock, name: mockProduct.name }),
  });
  Order.find = () => ({
    select: async () => [],
  });
  Order.insertMany = async (docs) =>
    docs.map((doc, idx) => ({ ...doc, _id: `507f1f77bcf86cd79943909${idx}` }));

  try {
    const buildReq = (userId, key) => ({
      user: {
        _id: userId,
        name: "Buyer",
        email: `${userId}@example.com`,
        phoneNumber: "9999999999",
        cart: [],
        order: [],
        save: async () => {},
      },
      body: {
        checkoutKey: key,
        cartProduct: [{ id: productId, quantity: 1 }],
        shippingAddress: {
          addressLine1: "123 Main St",
          city: "Mumbai",
          state: "MH",
          pinCode: "400001",
          country: "India",
        },
        paymentData: { methodName: "cod" },
      },
    });

    const resA = createMockRes();
    const resB = createMockRes();

    await Promise.all([
      submitOrder(buildReq("userA", "key-a"), resA),
      submitOrder(buildReq("userB", "key-b"), resB),
    ]);

    const statuses = [resA.statusCode, resB.statusCode].sort();
    assert.deepStrictEqual(statuses, [201, 409]);
    const failedRes = resA.statusCode === 409 ? resA : resB;
    assert.strictEqual(failedRes.body?.code, "INSUFFICIENT_STOCK");
    assert.strictEqual(failedRes.body?.unavailableItems?.[0]?.availableStock, 0);
    assert.strictEqual(stock, 0);
  } finally {
    Product.find = origFind;
    Product.findOneAndUpdate = origFindOneAndUpdate;
    Product.findById = origFindById;
    Order.find = origOrderFind;
    Order.insertMany = origInsertMany;
  }
});

test("submitOrder merges duplicate product lines and rejects before decrementing", async () => {
  const origFind = Product.find;
  const origFindOneAndUpdate = Product.findOneAndUpdate;

  const productId = "507f1f77bcf86cd799439021";
  let updateCalled = false;
  Product.find = async () => [
    {
      _id: productId,
      name: "Single Unit Item",
      stock: 1,
      sellingPrice: 500,
    },
  ];
  Product.findOneAndUpdate = async () => {
    updateCalled = true;
    return null;
  };

  try {
    const req = {
      user: {
        _id: "user1",
        name: "Buyer",
        email: "buyer@example.com",
        cart: [],
        order: [],
      },
      body: {
        cartProduct: [
          { id: productId, quantity: 1 },
          { id: productId, quantity: 1 },
        ],
        shippingAddress: {
          addressLine1: "123 Main St",
          city: "Mumbai",
          state: "MH",
          pinCode: "400001",
          country: "India",
        },
        paymentData: { methodName: "cod" },
      },
    };
    const res = createMockRes();
    await submitOrder(req, res);

    assert.strictEqual(res.statusCode, 409);
    assert.strictEqual(res.body?.code, "INSUFFICIENT_STOCK");
    assert.strictEqual(updateCalled, false);
  } finally {
    Product.find = origFind;
    Product.findOneAndUpdate = origFindOneAndUpdate;
  }
});

test("addToCart rejects quantities exceeding available stock with 409", async () => {
  const origFindOne = Product.findOne;
  const productId = "507f1f77bcf86cd799439031";
  Product.findOne = async () => ({
    _id: productId,
    name: "Last One",
    stock: 1,
  });

  try {
    const req = {
      user: {
        cart: [{ productId, quantity: 1 }],
        save: async () => {},
      },
      body: { productId, quantity: 1 },
    };
    const res = createMockRes();
    await addToCart(req, res);
    assert.strictEqual(res.statusCode, 409);
    assert.strictEqual(res.body?.availableStock, 1);
  } finally {
    Product.findOne = origFindOne;
  }
});

test("submitOrder fromCart rejects mismatched frontend cartProduct with 409 and uses DB price", async () => {
  const origFind = Product.find;
  const origFindOneAndUpdate = Product.findOneAndUpdate;
  const origOrderFind = Order.find;
  const origInsertMany = Order.insertMany;

  const productId = "507f1f77bcf86cd799439041";
  const sellerId = "507f1f77bcf86cd799439042";
  let insertedDocs = [];

  Product.find = async () => [
    {
      _id: productId,
      name: "DB Authority Watch",
      stock: 5,
      sellingPrice: 2000,
      mrpPrice: 2500,
      sellerId,
    },
  ];
  Product.findOneAndUpdate = async () => ({
    _id: productId,
    name: "DB Authority Watch",
    stock: 3,
    inStock: true,
    sellingPrice: 2000,
    mrpPrice: 2500,
    sellerId,
  });
  Order.find = () => ({ select: async () => [] });
  Order.insertMany = async (docs) => {
    insertedDocs = docs;
    return docs.map((doc, idx) => ({ ...doc, _id: `507f1f77bcf86cd79943908${idx}` }));
  };

  try {
    const mismatchReq = {
      user: {
        _id: "user1",
        name: "Buyer",
        email: "buyer@example.com",
        cart: [{ productId, quantity: 2 }],
        order: [],
        save: async () => {},
      },
      body: {
        fromCart: true,
        cartProduct: [{ id: productId, quantity: 1, sellingPrice: 1 }],
        shippingAddress: {
          addressLine1: "123 Main St",
          city: "Mumbai",
          state: "MH",
          pinCode: "400001",
          country: "India",
        },
        paymentData: { methodName: "cod" },
      },
    };
    const mismatchRes = createMockRes();
    await submitOrder(mismatchReq, mismatchRes);
    assert.strictEqual(mismatchRes.statusCode, 409);
    assert.strictEqual(mismatchRes.body?.code, "CART_UPDATED");

    const validReq = {
      ...mismatchReq,
      body: {
        ...mismatchReq.body,
        cartProduct: [{ id: productId, quantity: 2, sellingPrice: 1 }],
      },
    };
    const validRes = createMockRes();
    await submitOrder(validReq, validRes);
    assert.strictEqual(validRes.statusCode, 201);
    assert.strictEqual(insertedDocs[0]?.totalSellingPrice, 4000);
    assert.strictEqual(insertedDocs[0]?.grandTotal, 4000);
  } finally {
    Product.find = origFind;
    Product.findOneAndUpdate = origFindOneAndUpdate;
    Order.find = origOrderFind;
    Order.insertMany = origInsertMany;
  }
});

test("getCartItems prunes hidden or deleted products from DB cart and returns DB details", async () => {
  const origFind = Product.find;
  const visibleId = "507f1f77bcf86cd799439051";
  const hiddenId = "507f1f77bcf86cd799439052";
  let saved = false;

  Product.find = async () => [
    {
      _id: visibleId,
      name: "Visible Item",
      price: 500,
      sellingPrice: 450,
      mrpPrice: 600,
      stock: 4,
      inStock: true,
      image: ["img.png"],
    },
  ];

  try {
    const req = {
      user: {
        cart: [
          { productId: visibleId, quantity: 2 },
          { productId: hiddenId, quantity: 1 },
        ],
        save: async () => {
          saved = true;
        },
      },
    };
    const res = createMockRes();
    await getCartItems(req, res);

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body?.cartCount, 1);
    assert.strictEqual(res.body?.cartProduct?.length, 1);
    assert.strictEqual(res.body?.cartProduct?.[0]?.sellingPrice, 450);
    assert.strictEqual(req.user.cart.length, 1);
    assert.strictEqual(saved, true);
  } finally {
    Product.find = origFind;
  }
});

test("submitOrder rolls back decremented stock and created orders when saving fails", async () => {
  const origFind = Product.find;
  const origFindOneAndUpdate = Product.findOneAndUpdate;
  const origUpdateOne = Product.updateOne;
  const origOrderFind = Order.find;
  const origInsertMany = Order.insertMany;
  const origDeleteMany = Order.deleteMany;

  const productId = "507f1f77bcf86cd799439061";
  let stockRestored = false;
  let ordersDeleted = false;

  Product.find = async () => [
    {
      _id: productId,
      name: "Rollback Test Item",
      stock: 3,
      sellingPrice: 1000,
      mrpPrice: 1200,
    },
  ];
  Product.findOneAndUpdate = async () => ({
    _id: productId,
    name: "Rollback Test Item",
    stock: 2,
    inStock: true,
    sellingPrice: 1000,
    mrpPrice: 1200,
  });
  Product.updateOne = async () => {
    stockRestored = true;
    return { modifiedCount: 1 };
  };
  Order.find = () => ({ select: async () => [] });
  Order.insertMany = async (docs) =>
    docs.map((doc, idx) => ({ ...doc, _id: `507f1f77bcf86cd79943907${idx}` }));
  Order.deleteMany = async () => {
    ordersDeleted = true;
    return { deletedCount: 1 };
  };

  try {
    const req = {
      user: {
        _id: "user1",
        name: "Buyer",
        email: "buyer@example.com",
        cart: [{ productId, quantity: 1 }],
        order: [],
        save: async () => {
          throw new Error("Simulated user save failure");
        },
      },
      body: {
        fromCart: true,
        cartProduct: [{ id: productId, quantity: 1 }],
        shippingAddress: {
          addressLine1: "123 Main St",
          city: "Mumbai",
          state: "MH",
          pinCode: "400001",
          country: "India",
        },
        paymentData: { methodName: "cod" },
      },
    };
    const res = createMockRes();
    await submitOrder(req, res);

    assert.strictEqual(res.statusCode, 500);
    assert.strictEqual(stockRestored, true);
    assert.strictEqual(ordersDeleted, true);
  } finally {
    Product.find = origFind;
    Product.findOneAndUpdate = origFindOneAndUpdate;
    Product.updateOne = origUpdateOne;
    Order.find = origOrderFind;
    Order.insertMany = origInsertMany;
    Order.deleteMany = origDeleteMany;
  }
});

test("updateOrderStatus concurrent cancellations restore stock only once", async () => {
  const origOrderFindById = Order.findById;
  const origOrderFindOneAndUpdate = Order.findOneAndUpdate;
  const origProductUpdateOne = Product.updateOne;

  const orderId = "507f1f77bcf86cd799439081";
  const sellerId = "507f1f77bcf86cd799439082";
  const productId = "507f1f77bcf86cd799439083";

  let currentStatus = "order placed";
  let stock = 4;

  Order.findById = async () => ({
    _id: orderId,
    sellerId,
    orderStatus: currentStatus,
    orderItems: [{ productId, quantity: 2 }],
  });
  Order.findOneAndUpdate = async (filter, update) => {
    const locked = filter?.orderStatus?.$nin || [];
    if (locked.includes(currentStatus)) return null;
    currentStatus = update.$set.orderStatus;
    return {
      _id: orderId,
      sellerId,
      orderStatus: currentStatus,
      orderItems: [{ productId, quantity: 2 }],
    };
  };
  Product.updateOne = async () => {
    stock += 2;
    return { modifiedCount: 1 };
  };

  try {
    const buildReq = () => ({
      params: { id: orderId },
      user: { sellerId },
      body: { orderStatus: "cancelled" },
    });
    const res1 = createMockRes();
    const res2 = createMockRes();

    await Promise.all([
      updateOrderStatus(buildReq(), res1),
      updateOrderStatus(buildReq(), res2),
    ]);

    const statuses = [res1.statusCode, res2.statusCode].sort();
    assert.deepStrictEqual(statuses, [200, 400]);
    assert.strictEqual(stock, 6);
  } finally {
    Order.findById = origOrderFindById;
    Order.findOneAndUpdate = origOrderFindOneAndUpdate;
    Product.updateOne = origProductUpdateOne;
  }
});

test("submitOrder validates incomplete non-COD payment details before inventory lookup", async () => {
  const origOrderFind = Order.find;
  Order.find = () => ({ select: async () => [] });

  try {
    const req = {
      user: { _id: "user1", name: "Buyer", email: "buyer@example.com", cart: [] },
      body: {
        cartProduct: [{ id: "507f1f77bcf86cd799439091", quantity: 1 }],
        shippingAddress: {
          addressLine1: "123 Main St",
          city: "Mumbai",
          state: "MH",
          pinCode: "400001",
          country: "India",
        },
        paymentData: { methodName: "upi", methodDetail: { upiId: "invalid-upi" } },
      },
    };
    const res = createMockRes();
    await submitOrder(req, res);
    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(res.body?.success, false);
  } finally {
    Order.find = origOrderFind;
  }
});

test("resetPassword enforces single-use resetToken jti and bumps tokenVersion", async () => {
  const origSecret = process.env.JWT_SECRET_KEY;
  const origFindOne = User.findOne;
  process.env.JWT_SECRET_KEY = "test-secret-key-for-unit-tests";

  const mockUser = {
    _id: "507f1f77bcf86cd799439095",
    email: "user@example.com",
    status: "active",
    resetTokenJti: "jti-123",
    tokenVersion: 0,
    save: async () => {},
  };
  User.findOne = async () => mockUser;

  try {
    const resetToken = jwt.sign(
      {
        email: "user@example.com",
        purpose: "password_reset",
        isOtpVerified: true,
        jti: "jti-123",
      },
      process.env.JWT_SECRET_KEY,
      { expiresIn: "10m" }
    );

    const req = { body: { resetToken, newPassword: "NewPassword@1" } };
    const firstRes = createMockRes();
    await resetPassword(req, firstRes);
    assert.strictEqual(firstRes.statusCode, 200);
    assert.strictEqual(mockUser.resetTokenJti, null);
    assert.strictEqual(mockUser.tokenVersion, 1);

    const replayRes = createMockRes();
    await resetPassword(req, replayRes);
    assert.strictEqual(replayRes.statusCode, 401);
  } finally {
    User.findOne = origFindOne;
    if (origSecret === undefined) delete process.env.JWT_SECRET_KEY;
    else process.env.JWT_SECRET_KEY = origSecret;
  }
});

test("userAuthentication rejects session tokens with outdated tokenVersion", async () => {
  const origSecret = process.env.JWT_SECRET_KEY;
  const origFindById = User.findById;
  process.env.JWT_SECRET_KEY = "test-secret-key-for-unit-tests";

  User.findById = async () => ({
    _id: "507f1f77bcf86cd799439096",
    status: "active",
    tokenVersion: 2,
  });

  try {
    const staleToken = jwt.sign(
      { userId: "507f1f77bcf86cd799439096", tokenVersion: 1 },
      process.env.JWT_SECRET_KEY,
      { expiresIn: "1h" }
    );
    const req = { headers: { authorization: `Bearer ${staleToken}` } };
    const res = createMockRes();
    let nextCalled = false;
    await userAuthentication(req, res, () => {
      nextCalled = true;
    });
    assert.strictEqual(nextCalled, false);
    assert.strictEqual(res.statusCode, 401);
  } finally {
    User.findById = origFindById;
    if (origSecret === undefined) delete process.env.JWT_SECRET_KEY;
    else process.env.JWT_SECRET_KEY = origSecret;
  }
});

test("submitReview rejects non-integer ratings and duplicate reviews by same user", async () => {
  const origUpdateOne = Product.updateOne;
  const origFindOne = Product.findOne;
  const productId = "507f1f77bcf86cd799439097";

  Product.updateOne = async () => ({ matchedCount: 0 });
  Product.findOne = () => ({ select: () => ({ lean: async () => ({ _id: productId }) }) });

  try {
    const floatReq = {
      user: { _id: "507f1f77bcf86cd799439098", name: "Reviewer" },
      body: { productId, rating: 4.5, title: "Good", message: "Nice product" },
    };
    const floatRes = createMockRes();
    await submitReview(floatReq, floatRes);
    assert.strictEqual(floatRes.statusCode, 400);

    const dupReq = {
      user: { _id: "507f1f77bcf86cd799439098", name: "Reviewer" },
      body: { productId, rating: 5, title: "Great", message: "Second try" },
    };
    const dupRes = createMockRes();
    await submitReview(dupReq, dupRes);
    assert.strictEqual(dupRes.statusCode, 409);
  } finally {
    Product.updateOne = origUpdateOne;
    Product.findOne = origFindOne;
  }
});
