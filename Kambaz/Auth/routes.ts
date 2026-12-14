import type { Express, Request, Response } from "express";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import UserModel from "../Users/model";

declare module "express-session" {
  interface SessionData {
    userId?: string;
  }
}

export default function AuthRoutes(app: Express) {
  const signup = async (req: Request, res: Response) => {
    const { username, password, firstName, lastName } = req.body;

    if (
      typeof username !== "string" ||
      !username.trim() ||
      typeof password !== "string" ||
      !password ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      res.status(400).json({
        message: "Valid username and password are required",
      });
      return;
    }

    const existing = await UserModel.findOne({
      username: username.trim(),
    });

    if (existing) {
      res.status(409).json({
        message: "Username already exists",
      });
      return;
    }

    try {
      const user = await UserModel.create({
        _id: randomUUID(),
        username: username.trim(),
        password: await bcrypt.hash(password, 12),
        firstName,
        lastName,
        role: "STUDENT",
      });

      req.session.userId = user._id!;

      res.status(201).json(
        await UserModel.findById(user._id)
      );
    } catch (error: any) {
      if (error.code === 11000) {
        res.status(409).json({
          message: "Username already exists",
        });
        return;
      }

      throw error;
    }
  };

  const signin = async (req: Request, res: Response) => {
    const { username, password } = req.body;

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      res.sendStatus(400);
      return;
    }

    const user = await UserModel.findOne({
      username: username.trim(),
    }).select("+password");

    if (
      !user ||
      !user.password ||
      !user.password.startsWith("$2") ||
      !(await bcrypt.compare(password, user.password))
    ) {
      res.status(401).json({
        message: "Invalid username or password",
      });
      return;
    }

    req.session.regenerate(async (error) => {
      if (error) {
        res.sendStatus(500);
        return;
      }

      req.session.userId = user._id!;

      const safeUser = user.toObject();
      const { password: _, ...profile } = safeUser;
      res.json(profile);
    });
  };

  const profile = async (req: Request, res: Response) => {
    if (!req.session.userId) {
      res.sendStatus(401);
      return;
    }

    const user = await UserModel.findById(req.session.userId);

    if (!user) {
      res.sendStatus(401);
      return;
    }

    res.json(user);
  };

  const signout = (req: Request, res: Response) => {
    req.session.destroy((error) => {
      if (error) {
        res.sendStatus(500);
        return;
      }

      res.clearCookie("connect.sid", {
        path: "/",
        secure: process.env.SERVER_ENV === "production",
        sameSite: process.env.SERVER_ENV === "production"
          ? "none"
          : "lax",
      });

      res.sendStatus(200);
    });
  };

  for (const prefix of ["/api/users", "/api/auth"]) {
    app.post(`${prefix}/signup`, signup);
    app.post(`${prefix}/signin`, signin);
    app.post(`${prefix}/profile`, profile);
    app.get(`${prefix}/profile`, profile);
    app.post(`${prefix}/signout`, signout);
  }
}
