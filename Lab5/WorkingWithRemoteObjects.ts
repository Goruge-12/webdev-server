import type { Express } from "express";

const assignment = {
  id: 1,
  title: "NodeJS Assignment",
  description: "Create a NodeJS server with ExpressJS",
  due: "2021-10-10",
  completed: false,
  score: 0,
};

const module = {
  id: 1,
  name: "Introduction to NodeJS",
  description: "Learn how to create an Express server",
  course: "RS101",
};

export default function WorkingWithRemoteObjects(app: Express) {
  app.get("/lab5/assignment", (req, res) => {
    res.json(assignment);
  });

  app.get("/lab5/assignment/title", (req, res) => {
    res.send(assignment.title);
  });

  app.get("/lab5/assignment/title/:title", (req, res) => {
    assignment.title = req.params.title;
    res.json(assignment);
  });

  app.get("/lab5/assignment/description/:description", (req, res) => {
    assignment.description = req.params.description;
    res.json(assignment);
  });

  app.get("/lab5/assignment/score/:score", (req, res) => {
    assignment.score = Number(req.params.score);
    res.json(assignment);
  });

  app.get("/lab5/assignment/completed/:completed", (req, res) => {
    assignment.completed = req.params.completed === "true";
    res.json(assignment);
  });

  app.get("/lab5/assignment/due/:due", (req, res) => {
    assignment.due = req.params.due;
    res.json(assignment);
  });

  app.get("/lab5/module", (req, res) => {
    res.json(module);
  });

  app.get("/lab5/module/name", (req, res) => {
    res.send(module.name);
  });

  app.get("/lab5/module/name/:name", (req, res) => {
    module.name = req.params.name;
    res.json(module);
  });

  app.get("/lab5/module/description/:description", (req, res) => {
    module.description = req.params.description;
    res.json(module);
  });
}
