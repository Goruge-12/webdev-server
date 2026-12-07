import type { Express } from "express";
import { randomUUID } from "node:crypto";
import { modules } from "../Database/index";

export default function ModulesRoutes(app: Express) {
  app.get("/api/courses/:courseId/modules", (req, res) => {
    res.json(
      modules.filter(
        (module) => module.course === req.params.courseId
      )
    );
  });

  app.post("/api/courses/:courseId/modules", (req, res) => {
    const newModule = {
      lessons: [],
      ...req.body,
      published: false,
      _id: randomUUID(),
      course: req.params.courseId,
    };

    modules.push(newModule);
    res.status(201).json(newModule);
  });

  app.put("/api/modules/:moduleId", (req, res) => {
    const index = modules.findIndex(
      (module) => module._id === req.params.moduleId
    );

    if (index === -1) {
      res.status(404).send("Module not found");
      return;
    }

    if (
      "published" in req.body &&
      typeof req.body.published !== "boolean"
    ) {
      res.status(400).json({
        message: "Invalid publication status",
      });
      return;
    }

    modules[index] = {
      ...modules[index],
      ...req.body,
      _id: req.params.moduleId,
      course: modules[index].course,
    };

    res.json(modules[index]);
  });

  app.delete("/api/modules/:moduleId", (req, res) => {
    const index = modules.findIndex(
      (module) => module._id === req.params.moduleId
    );

    if (index === -1) {
      res.status(404).send("Module not found");
      return;
    }

    modules.splice(index, 1);
    res.json({ message: "Module deleted" });
  });
}
