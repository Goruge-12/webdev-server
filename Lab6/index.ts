import type { Express } from "express";
import mongoose from "mongoose";
import TodoRoutes from "./Todos/routes";

export default function Lab6(app: Express) {
  app.get("/lab6/status", (req, res) => {
    res.json({
      mongo: mongoose.connection.readyState === 1,
      configured: Boolean(process.env.DATABASE_CONNECTION_STRING),
    });
  });

  TodoRoutes(app);
}
