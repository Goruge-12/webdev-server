import type { Express } from "express";

export default function PathParameters(app: Express) {
  app.get("/lab5/add/:a/:b", (req, res) => {
    res.send(`${Number(req.params.a) + Number(req.params.b)}`);
  });

  app.get("/lab5/subtract/:a/:b", (req, res) => {
    res.send(`${Number(req.params.a) - Number(req.params.b)}`);
  });

  app.get("/lab5/multiply/:a/:b", (req, res) => {
    res.send(`${Number(req.params.a) * Number(req.params.b)}`);
  });

  app.get("/lab5/divide/:a/:b", (req, res) => {
    const a = Number(req.params.a);
    const b = Number(req.params.b);

    if (b === 0) {
      res.status(400).send("Cannot divide by zero");
      return;
    }

    res.send(`${a / b}`);
  });
}
