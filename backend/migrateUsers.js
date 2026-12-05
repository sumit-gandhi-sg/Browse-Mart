import "./src/config/nodeCompat.js";
import mongoose from "mongoose";
import dotenv from "dotenv";
import connectDB from "./src/config/db-connect.js";

dotenv.config();

const isDryRun = process.argv.includes("--dry-run");

const migrateUsers = async () => {
  try {
    await connectDB();
    console.log(`Connected to MongoDB (${isDryRun ? "DRY RUN" : "APPLY MODE"}).`);

    const db = mongoose.connection.db;
    const usersCollection = db.collection("users");
    const users = await usersCollection.find({}).toArray();
    console.log(`Found ${users.length} user document(s).`);

    // Detect case/whitespace email collisions before mutating emails
    const emailGroups = new Map();
    for (const user of users) {
      if (typeof user.email === "string") {
        const normalized = user.email.trim().toLowerCase();
        const group = emailGroups.get(normalized) || [];
        group.push(user._id.toString());
        emailGroups.set(normalized, group);
      }
    }

    let updatedCount = 0;
    let skippedCollisions = 0;

    for (const user of users) {
      const setPayload = {};
      const unsetPayload = {};

      if (typeof user.email === "string") {
        const normalizedEmail = user.email.trim().toLowerCase();
        if (normalizedEmail && normalizedEmail !== user.email) {
          const collidingIds = emailGroups.get(normalizedEmail) || [];
          if (collidingIds.length > 1) {
            skippedCollisions++;
            console.warn(
              `[!] Email collision detected for "${normalizedEmail}" across IDs: ${collidingIds.join(", ")}. Skipping email update for ${user._id}.`
            );
          } else {
            setPayload.email = normalizedEmail;
          }
        }
      }

      if (user.googleId) {
        if (user.isVerified !== true) {
          setPayload.isVerified = true;
        }
        if (!user.password && user.hasPassword !== false) {
          setPayload.hasPassword = false;
        }
      }

      if (user.shippingAddress && user.shippingAddress.adressLine2 !== undefined) {
        if (!user.shippingAddress.addressLine2 && user.shippingAddress.adressLine2) {
          setPayload["shippingAddress.addressLine2"] = user.shippingAddress.adressLine2;
        }
        unsetPayload["shippingAddress.adressLine2"] = "";
      }

      const fallbackDate =
        typeof user._id?.getTimestamp === "function"
          ? user._id.getTimestamp()
          : new Date();

      if (!user.createdAt) {
        setPayload.createdAt = fallbackDate;
      }
      if (!user.updatedAt) {
        setPayload.updatedAt = fallbackDate;
      }

      const updateOps = {};
      if (Object.keys(setPayload).length > 0) updateOps.$set = setPayload;
      if (Object.keys(unsetPayload).length > 0) updateOps.$unset = unsetPayload;

      if (Object.keys(updateOps).length > 0) {
        updatedCount++;
        const changedKeys = [
          ...Object.keys(setPayload),
          ...Object.keys(unsetPayload).map((k) => `unset:${k}`),
        ].join(", ");

        if (isDryRun) {
          console.log(`[DRY RUN] Would update user ${user._id}: ${changedKeys}`);
        } else {
          await usersCollection.updateOne({ _id: user._id }, updateOps);
          console.log(`[OK] Migrated user ${user._id}: ${changedKeys}`);
        }
      }
    }

    console.log(
      `\nSummary: ${updatedCount} user(s) ${isDryRun ? "require updates" : "migrated"}, ${skippedCollisions} email collision(s) skipped.`
    );
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("User migration error:", error);
    process.exit(1);
  }
};

migrateUsers();
