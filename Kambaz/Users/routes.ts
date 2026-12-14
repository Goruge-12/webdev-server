import type { Express } from "express";
import UsersDao from "./dao";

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
}
