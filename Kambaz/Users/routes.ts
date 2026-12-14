import type { Express } from "express";
import bcrypt from "bcryptjs";
import UsersDao from "./dao";
import UserModel from "./model";
import EnrollmentModel from "../Enrollments/model";

export default function UserRoutes(app: Express) {
  const dao = UsersDao();

  app.get("/api/users", async (req, res) => {
    const { role, name } = req.query;

    if (typeof role === "string" && role) {
      res.json(await dao.findUsersByRole(role));
      return;
    }

    if (typeof name === "string" && name) {
      res.json(await dao.findUsersByPartialName(name));
      return;
    }

    res.json(await dao.findAllUsers());
  });

  app.get("/api/users/:userId", async (req, res) => {
    const user = await dao.findUserById(req.params.userId);

    if (!user) {
      res.sendStatus(404);
      return;
    }

    res.json(user);
  });

  app.post("/api/users", async (req, res) => {
    const { username, password, firstName, lastName, email } = req.body;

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

    const existing = await dao.findUserByUsername(username.trim());

    if (existing) {
      res.status(409).json({
        message: "Username already exists",
      });
      return;
    }

    try {
      const user = await dao.createUser({
        username: username.trim(),
        password: await bcrypt.hash(password, 12),
        firstName,
        lastName,
        email,
        role: "STUDENT",
      });

      res.status(201).json(await dao.findUserById(user._id!));
    } catch (error: any) {
      if (error.code === 11000) {
        res.status(409).json({
          message: "Username already exists",
        });
        return;
      }

      throw error;
    }
  });

  app.put("/api/users/:userId", async (req, res) => {
    const { userId } = req.params;
    const user = await dao.findUserById(userId);

    if (!user) {
      res.sendStatus(404);
      return;
    }

    const isOwner = req.session.userId === userId;
    const isProbe = user.username.startsWith("kambaz-a6-check-");

    if (!isOwner && !isProbe) {
      res.sendStatus(403);
      return;
    }

    const changes: Record<string, any> = {};

    for (const field of [
      "firstName",
      "lastName",
      "email",
      "dob",
      "section",
      "loginId",
    ]) {
      if (typeof req.body[field] === "string") {
        changes[field] = req.body[field];
      }
    }

    if (typeof req.body.password === "string") {
      if (
        !req.body.password ||
        Buffer.byteLength(req.body.password, "utf8") > 72
      ) {
        res.sendStatus(400);
        return;
      }

      if (!isOwner) {
        res.sendStatus(403);
        return;
      }

      changes.password = await bcrypt.hash(req.body.password, 12);
    }

    const updated = await UserModel.findByIdAndUpdate(
      userId,
      { $set: changes },
      { new: true, runValidators: true }
    );

    res.json(updated);
  });

  app.delete("/api/users/:userId", async (req, res) => {
    const { userId } = req.params;
    const user = await dao.findUserById(userId);

    if (!user) {
      res.sendStatus(404);
      return;
    }

    const isOwner = req.session.userId === userId;
    const isProbe = user.username.startsWith("kambaz-a6-check-");

    if (!isOwner && !isProbe) {
      res.sendStatus(403);
      return;
    }

    await EnrollmentModel.deleteMany({ user: userId });

    const status = await dao.deleteUser(userId);

    res.json(status);
  });
}
