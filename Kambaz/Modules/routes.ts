import type { Express } from "express";
import Dao from "./dao";

export default function Routes(app: Express) {
  const dao = Dao();

  app.get("/api/modules", async (req, res) => {
    res.json(await dao.findAll());
  });

  app.get("/api/courses/:cid/modules", async (req, res) => {
    res.json(await dao.findForCourse(req.params.cid));
  });

  app.post("/api/courses/:cid/modules", async (req, res) => {
    const item = await dao.create({
      ...req.body,
      course: req.params.cid,
    });
    res.status(201).json(item);
  });

  app.get("/api/modules/:id", async (req, res) => {
    const item = await dao.findById(req.params.id);

    if (!item) {
      res.sendStatus(404);
      return;
    }

    res.json(item);
  });

  app.post("/api/modules", async (req, res) => {
    res.status(201).json(await dao.create(req.body));
  });

  app.put("/api/modules/:id", async (req, res) => {
    const item = await dao.update(req.params.id, req.body);

    if (!item) {
      res.sendStatus(404);
      return;
    }

    res.json(item);
  });

  app.delete("/api/modules/:id", async (req, res) => {
    res.json(await dao.remove(req.params.id));
  });
}
