import type { Express } from "express";
import * as dao from "./dao";

export default function TodoRoutes(app: Express) {
  app.get("/lab6/todos", async (req, res) => {
    const { completed } = req.query;

    if (completed === "true" || completed === "false") {
      res.json(
        await dao.findTodosByCompleted(completed === "true")
      );
      return;
    }

    res.json(await dao.findAllTodos());
  });

  app.get("/lab6/todos/:id", async (req, res) => {
    const todo = await dao.findTodoById(req.params.id);

    if (!todo) {
      res.sendStatus(404);
      return;
    }

    res.json(todo);
  });

  app.post("/lab6/todos", async (req, res) => {
    const todo = await dao.createTodo(req.body);
    res.status(201).json(todo);
  });

  app.put("/lab6/todos/:id", async (req, res) => {
    await dao.updateTodo(req.params.id, req.body);
    res.json(await dao.findTodoById(req.params.id));
  });

  app.delete("/lab6/todos/:id", async (req, res) => {
    const status = await dao.deleteTodo(req.params.id);
    res.json(status);
  });
}
