import type { Express } from "express";

export default function Hello(app: Express) {
  app.get("/", (req, res) => {
    res.send("Welcome to the Web Development Server!");
  });

  app.get("/hello", (req, res) => {
    res.send("Life is good!");
  });
}
