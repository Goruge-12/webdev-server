import type { Express } from "express";

let todos = [
  { id: 1, title: "Task 1", description: "Complete Task 1", completed: false },
  { id: 2, title: "Task 2", description: "Complete Task 2", completed: true },
  { id: 3, title: "Task 3", description: "Complete Task 3", completed: false },
  { id: 4, title: "Task 4", description: "Complete Task 4", completed: true },
];

export default function WorkingWithRemoteArrays(app: Express) {
  app.get("/lab5/todos", (req, res) => {
    const completed = req.query.completed;

    if (completed === "true") {
      res.json(todos.filter((todo) => todo.completed));
      return;
    }

    if (completed === "false") {
      res.json(todos.filter((todo) => !todo.completed));
      return;
    }

    res.json(todos);
  });

  app.get("/lab5/todos/create", (req, res) => {
    todos.push({
      id: Date.now(),
      title: "New Task",
      description: "New Task Description",
      completed: false,
    });

    res.json(todos);
  });

  app.get("/lab5/todos/:id/delete", (req, res) => {
    todos = todos.filter(
      (todo) => todo.id !== Number(req.params.id)
    );

    res.json(todos);
  });

  app.get("/lab5/todos/:id/title/:title", (req, res) => {
    const todo = todos.find(
      (todo) => todo.id === Number(req.params.id)
    );

    if (!todo) {
      res.status(404).send("Todo not found");
      return;
    }

    todo.title = req.params.title;
    res.json(todos);
  });

  app.get("/lab5/todos/:id/description/:description", (req, res) => {
    const todo = todos.find(
      (todo) => todo.id === Number(req.params.id)
    );

    if (!todo) {
      res.status(404).send("Todo not found");
      return;
    }

    todo.description = req.params.description;
    res.json(todos);
  });

  app.get("/lab5/todos/:id/completed/:completed", (req, res) => {
    const todo = todos.find(
      (todo) => todo.id === Number(req.params.id)
    );

    if (!todo) {
      res.status(404).send("Todo not found");
      return;
    }

    todo.completed = req.params.completed === "true";
    res.json(todos);
  });

  app.get("/lab5/todos/:id", (req, res) => {
    const todo = todos.find(
      (todo) => todo.id === Number(req.params.id)
    );

    if (!todo) {
      res.status(404).send("Todo not found");
      return;
    }

    res.json(todo);
  });
}
