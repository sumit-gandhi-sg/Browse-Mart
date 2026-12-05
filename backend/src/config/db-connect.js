import mongoose from "mongoose";

let cachedConnection = null;
let cachedPromise = null;
let listenersAttached = false;

mongoose.set("strictQuery", true);

const getMongoUri = () => {
  const DB_URL = process.env.DB_URL;
  const DB_NAME = process.env.DB_NAME;

  if (!DB_URL) {
    throw new Error("DB_URL is not configured");
  }

  if (!DB_NAME) {
    return DB_URL;
  }

  const queryIndex = DB_URL.indexOf("?");
  if (queryIndex !== -1) {
    const base = DB_URL.slice(0, queryIndex).replace(/\/+$/, "");
    const query = DB_URL.slice(queryIndex);
    return `${base}/${DB_NAME}${query}`;
  }

  return `${DB_URL.replace(/\/+$/, "")}/${DB_NAME}`;
};

const connectDB = async () => {
  if (cachedConnection && mongoose.connection.readyState === 1) {
    return cachedConnection;
  }

  if (cachedPromise) {
    return cachedPromise;
  }

  if (!listenersAttached) {
    listenersAttached = true;
    mongoose.connection.on("disconnected", () => {
      cachedConnection = null;
      cachedPromise = null;
    });
    mongoose.connection.on("error", () => {
      cachedConnection = null;
      cachedPromise = null;
    });
  }

  const mongoUri = getMongoUri();

  cachedPromise = mongoose
    .connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
    })
    .then((mongooseInstance) => {
      cachedConnection = mongooseInstance;
      console.log("Database connected...");
      return mongooseInstance;
    })
    .catch((error) => {
      cachedPromise = null;
      cachedConnection = null;
      console.error("Database connection failed:", error.message);
      throw error;
    });

  return cachedPromise;
};

export default connectDB;
