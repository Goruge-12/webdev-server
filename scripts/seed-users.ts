import "dotenv/config";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import UserModel from "../Kambaz/Users/model";
import users from "../Database/users.json";

async function seedUsers() {
  try {
    const uri = process.env.DATABASE_CONNECTION_STRING;

    if (!uri) {
      throw new Error("DATABASE_CONNECTION_STRING is missing");
    }

    await mongoose.connect(uri);

    console.log("Connected to:", mongoose.connection.name);

    if (mongoose.connection.name !== "kambaz_ch6") {
      throw new Error("Incorrect database");
    }

    for (const user of users) {
      const normalizedUser = {
        ...user,
        username: user.loginId,
        role: user.role.toUpperCase(),
      };

      const existing = await UserModel.findById(user._id)
        .select("+password");

      await UserModel.updateOne(
        { _id: user._id },
        {
          $set: {
            ...normalizedUser,
            password: existing?.password || randomUUID(),
          },
        },
        { upsert: true, runValidators: true }
      );

      console.log("Imported:", normalizedUser.username);
    }

    console.log("Total users:", await UserModel.countDocuments());
  } finally {
    await mongoose.disconnect();
  }
}

seedUsers().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
