import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  formatNumber,
  swalWithCustomConfiguration,
  addressInputField,
  paymentMethods,
  calculateShippingCharges,
  getProductMrpPrice,
  getProductSellingPrice,
} from "../../utility/constant";
import { useTheme } from "../../Context/themeContext";
import { Button, Input } from "../../LIBS";
import { CheckoutSkeleton } from "../Common/ConsumerSkeletons";
import { useAuth } from "../../Context/authContext";
import { useUser } from "../../Context/userContext";
import { useCart } from "../../Context/cartContext";
import { MdLocationOn, MdPayment, MdShoppingBag, MdCheckCircle } from "react-icons/md";
import { FaLock, FaTruck, FaTag } from "react-icons/fa";
import { BsLightningChargeFill } from "react-icons/bs";
import "./style.css";

const SERVER_URL = import.meta.env.VITE_SERVER_URL;

/* ── Reusable styled field wrapper ── */
const FieldGroup = ({ label, required, error, children }) => (
  <div className="flex flex-col gap-1.5">
    {label && (
      <label className="text-sm font-semibold font-roboto text-gray-600 dark:text-gray-300">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
    )}
    {children}
    {error && <p className="text-red-500 text-xs font-roboto">{error}</p>}
  </div>
);

/* ── Section card wrapper ── */
const SectionCard = ({ icon, title, badge, isDark, children }) => (
  <div className={`rounded-2xl border p-5 flex flex-col gap-4 ${
    isDark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200 shadow-sm"
  }`}>
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div
          className={`p-2 rounded-xl ${
            isDark
              ? "bg-indigo-500/20 text-indigo-300"
              : "bg-indigo-100 text-indigo-600"
          }`}
        >
          {icon}
        </div>
        <h2 className={`font-bold font-roboto text-base ${isDark ? "text-white" : "text-gray-900"}`}>{title}</h2>
      </div>
      {badge}
    </div>
    <div className={`border-t ${isDark ? "border-gray-700" : "border-gray-100"}`} />
    {children}
  </div>
);

/* ── Themed input class builder ── */
const inputCls = (isDark, extraCls = "") =>
  `w-full px-3 py-2.5 rounded-xl border-2 outline-none font-roboto text-sm transition-all duration-200
  ${isDark
    ? "bg-gray-700 border-gray-600 text-white placeholder:text-gray-500 focus:border-indigo-500"
    : "bg-gray-50 border-gray-200 text-gray-900 placeholder:text-gray-400 focus:border-indigo-400 focus:bg-white"
  } ${extraCls}`;

const BuyNow = () => {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { authToken } = useAuth();
  const { productId } = useParams();
  const { userDetail, setUserDetail } = useUser();
  const { setCartCount } = useCart();
  const isDark = theme === "dark";

  const [isorderSubmitting, setIsOrderSubmitting] = useState(false);
  const [productArr, setProductArr] = useState([]);
  const [isDataFetching, setIsDataFetching] = useState(false);
  const [paymentData, setPaymentData] = useState({ methodName: "", methodDetail: {} });
  const [errors, setErrors] = useState({});
  const [shippingAddress, setShippingAddress] = useState({});
  const [customerPhone, setCustomerPhone] = useState("");
  const [isError, setIsError] = useState({});
  const generateCheckoutKey = () =>
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
  const checkoutKeyRef = useRef(generateCheckoutKey());

  useEffect(() => {
    checkoutKeyRef.current = generateCheckoutKey();
  }, [productId]);

  useEffect(() => {
    if (userDetail?.phoneNumber) {
      setCustomerPhone(userDetail.phoneNumber);
    }
  }, [userDetail?.phoneNumber]);

  const totalMRP = productArr?.reduce((t, p) => t + getProductMrpPrice(p) * p?.quantity, 0);
  const totalSelling = productArr?.reduce((t, p) => t + getProductSellingPrice(p) * p?.quantity, 0);
  const totalDiscount = totalMRP - totalSelling;
  const shippingCharges = calculateShippingCharges(productArr);
  const grandTotal = totalSelling + shippingCharges;
  const hasStockIssue = productArr?.some(
    (item) =>
      typeof item?.stock === "number" &&
      (item.stock <= 0 || (item?.quantity || 1) > item.stock)
  );

  /* ── API Calls ── */
  const getProductDataById = () => {
    setIsError({});
    setIsDataFetching(true);
    axios({ method: "get", url: `${SERVER_URL}/api/product/${productId}` })
      .then(({ data, status }) => {
        if (status === 200 && data?.product) setProductArr([{ ...data.product, quantity: 1 }]);
      })
      .catch((err) => {
        const { data, status } = err?.response || {};
        setIsError({
          error: data?.message || "Failed to load product.",
          status: status || 500,
        });
      })
      .finally(() => setIsDataFetching(false));
  };

  const getCartItem = () => {
    setIsError({});
    setIsDataFetching(true);
    axios({
      method: "POST",
      url: `${SERVER_URL}/api/user/get-cart-items`,
      headers: { Authorization: `Bearer ${authToken}` },
      data: { userId: userDetail?.id },
    })
      .then(({ data }) => setProductArr(data?.cartProduct || []))
      .catch((err) => {
        const { data, status } = err?.response || {};
        setIsError({
          error: data?.message || "Failed to load cart items.",
          status: status || 500,
        });
      })
      .finally(() => setIsDataFetching(false));
  };

  const validateCheckoutDetails = () => {
    let errs = {};
    if (!customerPhone?.toString().trim() || customerPhone.toString().trim().length < 10) {
      errs.customerPhone = "Valid phone number is required.";
    }
    addressInputField.forEach((field) => {
      if (field.required && !shippingAddress?.[field.value]) errs[field.value] = `${field.label} is required.`;
    });
    if (!paymentData?.methodName) {
      errs.methodName = "Please select a payment method.";
    }
    if (Object.keys(errs).length > 0) { setErrors(errs); return false; }
    return true;
  };

  const submitOrder = () => {
    if (isorderSubmitting || hasStockIssue) return;
    setIsOrderSubmitting(true);
    axios({
      method: "POST",
      url: `${SERVER_URL}/api/order/submit-order`,
      headers: { Authorization: `Bearer ${authToken}` },
      data: {
        cartProduct: productArr,
        shippingAddress,
        paymentData,
        phoneNumber: customerPhone,
        fromCart: !productId,
        checkoutKey: checkoutKeyRef.current,
      },
    })
      .then(({ data, status }) => {
        if (data?.updatedShippingAddress) {
          setUserDetail((prev) => ({ ...prev, shippingAddress: data?.updatedShippingAddress }));
        }
        if (typeof data?.cartCount === "number") {
          setCartCount(data.cartCount);
        }
        if (status === 200 || status === 201) {
          navigate("/order-success", { state: data?.orderIds });
        }
      })
      .catch((err) => {
        const { status, data } = err?.response || {};
        if (status === 409 || data?.code === "INSUFFICIENT_STOCK" || data?.code === "CART_UPDATED") {
          checkoutKeyRef.current = generateCheckoutKey();
          productId ? getProductDataById() : getCartItem();
        }
        swalWithCustomConfiguration?.fire(
          data?.code === "CART_UPDATED"
            ? "Cart Updated"
            : status === 409
            ? "Stock Updated"
            : "Oops!",
          data?.message || "Failed to place order. Please try again.",
          status === 409 ? "warning" : "error"
        );
      })
      .finally(() => {
        setIsOrderSubmitting(false);
      });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateCheckoutDetails()) return;
    setErrors({});
    submitOrder();
  };

  const handlePaymentMethodChange = (e) => {
    if (e.target.name === "paymentMethod") {
      setPaymentData({ methodName: e.target.value });
      setErrors((prev) => ({ ...prev, methodName: "" }));
    }
  };

  const handleShippingAddressChange = (e) => {
    const { name, value } = e.target;
    if (value) setErrors((prev) => ({ ...prev, [name]: "" }));
    if (name === "pinCode" && value.length > 6) return;
    setShippingAddress((prev) => ({
      ...prev,
      [name]: name === "isDefaultShippingAddress" ? e?.target?.checked : value,
    }));
  };

  const hasValidSavedPhone = Boolean(
    userDetail?.phoneNumber && userDetail.phoneNumber.toString().trim().length >= 10
  );

  useEffect(() => {
    if (authToken) {
      productId ? getProductDataById() : getCartItem();
    }
  }, [productId, authToken]);
  useEffect(() => {
    if (!authToken) navigate("/login");
  }, [authToken, navigate]);
  useEffect(() => { window.scrollTo(0, 0); }, []);

  if (isDataFetching) return <CheckoutSkeleton />;

  if (!isDataFetching && (isError?.error || productArr?.length === 0)) {
    return (
      <div className={`min-h-screen flex flex-col items-center justify-center gap-4 p-6 ${isDark ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"}`}>
        <h2 className="text-2xl font-bold font-roboto">
          {isError?.error || "No items available for checkout"}
        </h2>
        <Button
          btntext={productId ? "Back to Products" : "Return to Cart"}
          onClick={() => navigate(productId ? "/products" : "/cart")}
          className="rounded-xl bg-indigo-600 px-6 py-2.5 text-white hover:bg-indigo-700"
        />
      </div>
    );
  }

  return (
    productArr?.length > 0 && (
      <div className={`min-h-screen w-full transition-all duration-300 ${isDark ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"}`}>

        {/* ── Page Header ── */}
        <div className={`sticky top-[72px] z-30 border-b px-6 py-3 flex items-center gap-3 ${
          isDark ? "bg-gray-900/95 border-gray-700 backdrop-blur" : "bg-white/95 border-gray-200 backdrop-blur shadow-sm"
        }`}>
          <div className="p-2 bg-indigo-600 rounded-xl">
            <BsLightningChargeFill className="text-white text-sm" />
          </div>
          <h1 className={`text-lg font-bold font-roboto ${isDark ? "text-white" : "text-gray-900"}`}>
            Secure Checkout
          </h1>
          <div className="ml-auto flex items-center gap-1.5 text-green-600">
            <FaLock className="text-xs" />
            <span className="text-xs font-roboto font-semibold">SSL Secured</span>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 py-6 flex gap-6 mobile:flex-col mobile:items-stretch tablet:flex-row tablet:items-start">

          {/* ════ LEFT COLUMN — Forms ════ */}
          <div className="flex-1 min-w-0 flex flex-col gap-5">

            {/* ── Customer Details ── */}
            <SectionCard
              icon={<MdShoppingBag className="text-lg" />}
              title="Customer Details"
              isDark={isDark}
            >
              <div className="grid grid-cols-2 gap-4 mobile:grid-cols-1 small-device:grid-cols-2">
                <FieldGroup label="Full Name" required>
                  <Input
                    type="text" name="name" id="name"
                    className={inputCls(isDark, userDetail?.name ? "cursor-not-allowed opacity-70" : "")}
                    placeholder="Your name"
                    value={userDetail?.name?.toCapitalize?.() || ""}
                    disabled={!!userDetail?.name}
                    onChange={() => {}}
                  />
                </FieldGroup>
                <FieldGroup label="Phone Number" required error={errors.customerPhone}>
                  <Input
                    type="tel" name="phoneNumber" id="phoneNumber"
                    className={inputCls(isDark, hasValidSavedPhone ? "cursor-not-allowed opacity-70" : "")}
                    placeholder="Phone number"
                    value={customerPhone}
                    disabled={hasValidSavedPhone}
                    onChange={(e) => {
                      setCustomerPhone(e.target.value);
                      if (errors.customerPhone) setErrors((prev) => ({ ...prev, customerPhone: "" }));
                    }}
                  />
                </FieldGroup>
              </div>
            </SectionCard>

            {/* ── Shipping Address ── */}
            <SectionCard
              icon={<MdLocationOn className="text-lg" />}
              title="Shipping Address"
              isDark={isDark}
              badge={
                userDetail?.shippingAddress && Object.keys(userDetail?.shippingAddress).length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      const saved = userDetail.shippingAddress;
                      setShippingAddress({
                        ...saved,
                        addressLine2: saved.addressLine2 || saved.adressLine2 || "",
                      });
                      setErrors((prev) => ({
                        ...prev,
                        addressLine1: "",
                        addressLine2: "",
                        city: "",
                        state: "",
                        pinCode: "",
                        country: "",
                      }));
                    }}
                    className={`text-xs font-semibold font-roboto px-3 py-1.5 rounded-lg border transition-all duration-200 ${
                      isDark
                        ? "border-indigo-500 text-indigo-400 hover:bg-indigo-900/30"
                        : "border-indigo-300 text-indigo-600 hover:bg-indigo-50"
                    }`}
                  >
                    Use Default Address
                  </button>
                ) : null
              }
            >
              <div className="grid grid-cols-2 gap-4 mobile:grid-cols-1 small-device:grid-cols-2 laptop:grid-cols-3">
                {addressInputField.map(({ label, type, placeholder, value, id, name, required }, index) => (
                  <FieldGroup key={index} label={label} required={required} error={errors[name]}>
                    <Input
                      type={type} id={id} name={name}
                      className={inputCls(isDark)}
                      placeholder={placeholder}
                      onChange={handleShippingAddressChange}
                      value={shippingAddress?.[value] || ""}
                    />
                  </FieldGroup>
                ))}
              </div>

              {/* Save as default checkbox */}
              <label className="flex items-center gap-2.5 cursor-pointer w-max">
                <input
                  type="checkbox"
                  id="isDefaultShippingAddress"
                  name="isDefaultShippingAddress"
                  onChange={handleShippingAddressChange}
                  checked={shippingAddress?.isDefaultShippingAddress || false}
                  className="w-4 h-4 accent-indigo-600 cursor-pointer"
                />
                <span className={`text-sm font-roboto ${isDark ? "text-gray-300" : "text-gray-600"}`}>
                  Save as default shipping address
                </span>
              </label>
            </SectionCard>

            {/* ── Payment Method ── */}
            <SectionCard
              icon={<MdPayment className="text-lg" />}
              title="Payment Method"
              isDark={isDark}
            >
              {/* Method selector pills — stacked on mobile, row on tablet+ */}
              <div className="flex flex-col gap-2 small-device:flex-row small-device:gap-3">
                {paymentMethods.map((method) => {
                  const isSelected = paymentData.methodName === method.value;
                  const isDisabled = Boolean(method.disabled);
                  return (
                    <label
                      key={method.id}
                      htmlFor={method.id}
                      className={`
                        flex-1 flex items-center gap-2.5
                        px-4 py-3 rounded-xl border-2 text-sm font-semibold font-roboto
                        transition-all duration-200 whitespace-nowrap
                        ${isDisabled
                          ? isDark
                            ? "cursor-not-allowed border-gray-700 bg-gray-800/50 text-gray-500"
                            : "cursor-not-allowed border-gray-200 bg-gray-100/70 text-gray-400"
                          : "cursor-pointer"
                        }
                        ${!isDisabled && isSelected
                          ? "bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-200"
                          : !isDisabled && isDark
                            ? "border-gray-600 text-gray-300 hover:border-indigo-500 hover:bg-indigo-900/20"
                            : !isDisabled
                              ? "border-gray-200 text-gray-600 hover:border-indigo-300 hover:bg-indigo-50"
                              : ""
                        }
                      `}
                    >
                      <input
                        type="radio" id={method.id} name="paymentMethod" value={method.value}
                        checked={isSelected} onChange={handlePaymentMethodChange}
                        disabled={isDisabled}
                        className="sr-only"
                      />
                      {method.value === "cod" && <FaTruck className={`flex-shrink-0 ${isSelected ? "text-white" : "text-indigo-500"}`} />}
                      {method.label}
                      {isDisabled && (
                        <span className={`ml-auto rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${
                          isDark ? "bg-gray-700 text-gray-400" : "bg-gray-200 text-gray-500"
                        }`}>
                          Coming soon
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>

              {errors.methodName && <p className="text-red-500 text-xs font-roboto">{errors.methodName}</p>}

              {/* COD note */}
              {paymentData?.methodName === "cod" && (
                <div className={`flex items-center gap-2 p-3 rounded-xl text-sm font-roboto ${
                  isDark ? "bg-yellow-900/30 text-yellow-300 border border-yellow-800" : "bg-yellow-50 text-yellow-700 border border-yellow-200"
                }`}>
                  <FaTruck />
                  Pay in cash when your order is delivered. No advance needed.
                </div>
              )}
            </SectionCard>
          </div>

          {/* ════ RIGHT COLUMN — Order Summary ════ */}
          <div className="w-full tablet:w-[280px] laptop:w-[360px] flex-shrink-0 flex flex-col gap-4 tablet:sticky tablet:top-20">

            {/* Products list */}
            <div className={`rounded-2xl border p-5 ${isDark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200 shadow-sm"}`}>
              <div className="flex items-center gap-2 mb-4">
                <MdShoppingBag className="text-indigo-500" />
                <h2 className={`font-bold font-roboto text-base ${isDark ? "text-white" : "text-gray-900"}`}>
                  Your Order ({productArr.length} item{productArr.length !== 1 ? "s" : ""})
                </h2>
              </div>
              <div className={`border-t mb-4 ${isDark ? "border-gray-700" : "border-gray-100"}`} />

              <div className="fancy-scroll flex flex-col gap-3 max-h-[260px] overflow-y-auto pr-2">
                {productArr?.map((product, index) => (
                  <div key={index} className="flex gap-3">
                    <div
                      className={`w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 ${
                        isDark ? "bg-gray-700" : "bg-gray-100"
                      }`}
                    >
                      <img
                        src={
                          Array.isArray(product?.image)
                            ? product.image[0]
                            : product?.image || "/product-placeholder.svg"
                        }
                        alt={product?.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                      <p className={`font-semibold font-roboto text-sm line-clamp-2 leading-snug ${isDark ? "text-white" : "text-gray-900"}`}>
                        {product?.name}
                      </p>
                      <p className={`text-xs font-roboto ${isDark ? "text-gray-400" : "text-gray-500"}`}>
                        Qty: {product?.quantity} × {formatNumber(getProductSellingPrice(product))}
                      </p>
                      {typeof product?.stock === "number" && (product.stock <= 0 || (product?.quantity || 1) > product.stock) ? (
                        <p className="text-[11px] font-semibold text-red-500">
                          {product.stock <= 0 ? "Out of stock" : `Only ${product.stock} available`}
                        </p>
                      ) : typeof product?.stock === "number" && product.stock <= 5 ? (
                        <p className="text-[11px] font-semibold text-amber-500">
                          Only {product.stock} left in stock
                        </p>
                      ) : null}
                      <p className={`text-sm font-bold font-roboto ${isDark ? "text-indigo-300" : "text-indigo-600"}`}>
                        {formatNumber(getProductSellingPrice(product) * product?.quantity)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Price Breakdown */}
            <div className={`rounded-2xl border p-5 flex flex-col gap-3 ${isDark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200 shadow-sm"}`}>
              <div className="flex items-center gap-2 mb-1">
                <FaTag className="text-indigo-500 text-sm" />
                <h2 className={`font-bold font-roboto text-base ${isDark ? "text-white" : "text-gray-900"}`}>Price Details</h2>
              </div>
              <div className={`border-t ${isDark ? "border-gray-700" : "border-gray-100"}`} />

              {[
                { label: "MRP Total", value: formatNumber(totalMRP), muted: true },
                { label: "Discount", value: totalDiscount > 0 ? `- ${formatNumber(totalDiscount)}` : "₹0", green: totalDiscount > 0 },
                { label: "Shipping", value: shippingCharges > 0 ? formatNumber(shippingCharges) : "FREE", green: shippingCharges === 0 },
              ].map(({ label, value, muted, green }) => (
                <div key={label} className="flex justify-between items-center">
                  <span className={`text-sm font-roboto ${isDark ? "text-gray-400" : "text-gray-500"}`}>{label}</span>
                  <span className={`text-sm font-semibold font-roboto ${
                    green ? "text-green-500" : muted ? isDark ? "text-gray-300" : "text-gray-600" : isDark ? "text-white" : "text-gray-900"
                  }`}>{value}</span>
                </div>
              ))}

              <div className={`border-t pt-3 mt-1 ${isDark ? "border-gray-700" : "border-gray-100"}`} />
              <div className="flex justify-between items-center">
                <span className={`font-bold font-roboto text-base ${isDark ? "text-white" : "text-gray-900"}`}>Grand Total</span>
                <span className={`font-bold font-roboto text-lg ${isDark ? "text-indigo-400" : "text-indigo-600"}`}>{formatNumber(grandTotal)}</span>
              </div>

              {totalDiscount > 0 && (
                <div className="flex items-center gap-1.5 px-3 py-2 bg-green-50 border border-green-200 rounded-xl">
                  <MdCheckCircle className="text-green-500 text-sm flex-shrink-0" />
                  <p className="text-green-700 text-xs font-semibold font-roboto">
                    You save {formatNumber(totalDiscount)} on this order!
                  </p>
                </div>
              )}
            </div>

            {/* Place Order CTA */}
            {hasStockIssue && (
              <p className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">
                One or more items are out of stock or exceed remaining inventory. Return to {productId ? "the product page" : "your cart"} to update quantities.
              </p>
            )}
            <button
              onClick={handleSubmit}
              disabled={isorderSubmitting || hasStockIssue}
              className={`
                w-full py-3.5 rounded-2xl font-roboto font-bold text-base text-white
                flex items-center justify-center gap-2
                transition-all duration-200 shadow-lg
                ${isorderSubmitting || hasStockIssue
                  ? "bg-indigo-400 cursor-not-allowed"
                  : "bg-indigo-600 hover:bg-indigo-700 hover:shadow-indigo-300 hover:scale-[1.02] active:scale-100"
                }
              `}
            >
              {isorderSubmitting ? (
                <>
                  <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Placing Order...
                </>
              ) : (
                <>
                  <BsLightningChargeFill />
                  Place Order · {formatNumber(grandTotal)}
                </>
              )}
            </button>

            {/* Trust strip */}
            <div className={`flex items-center justify-center gap-3 py-2 text-xs font-roboto ${isDark ? "text-gray-500" : "text-gray-400"}`}>
              <span className="flex items-center gap-1"><FaLock /> Secure</span>
              <span>·</span>
              <span className="flex items-center gap-1"><FaTruck /> Fast Delivery</span>
              <span>·</span>
              <span className="flex items-center gap-1"><MdCheckCircle /> Easy Returns</span>
            </div>
          </div>

        </div>
      </div>
    )
  );
};

export default BuyNow;
