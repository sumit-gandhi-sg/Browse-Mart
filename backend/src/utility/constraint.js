import crypto from "crypto";

export const generateOrderId = (inputDate = new Date()) => {
  const dateObj = inputDate instanceof Date ? inputDate : new Date(inputDate);
  const validDate = Number.isNaN(dateObj.getTime()) ? new Date() : dateObj;

  const year = validDate.getUTCFullYear();
  const month = String(validDate.getUTCMonth() + 1).padStart(2, "0");
  const day = String(validDate.getUTCDate()).padStart(2, "0");
  const hours = String(validDate.getUTCHours()).padStart(2, "0");
  const minutes = String(validDate.getUTCMinutes()).padStart(2, "0");
  const seconds = String(validDate.getUTCSeconds()).padStart(2, "0");

  const randomSuffix = crypto.randomInt(10000000, 100000000);
  return `ORD-${year}${month}${day}-${hours}${minutes}${seconds}-${randomSuffix}`;
};
