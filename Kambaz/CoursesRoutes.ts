import type { Express } from "express";
import { randomUUID } from "node:crypto";
import { courses } from "../Database/index";
import CourseImage from "./CourseImageModel";

export default function CoursesRoutes(app: Express) {
  app.get("/api/courses", (req, res) => {
    res.json(courses);
  });

  app.get("/api/courses/:courseId", (req, res) => {
    const course = courses.find(
      (course) => course._id === req.params.courseId
    );

    if (!course) {
      res.status(404).send("Course not found");
      return;
    }

    res.json(course);
  });

  app.post("/api/courses", (req, res) => {
    const newCourse = {
      ...req.body,
      _id: randomUUID(),
    };

    courses.push(newCourse);
    res.status(201).json(newCourse);
  });

  app.put("/api/courses/:courseId", (req, res) => {
    const index = courses.findIndex(
      (course) => course._id === req.params.courseId
    );

    if (index === -1) {
      res.status(404).send("Course not found");
      return;
    }

    courses[index] = {
      ...courses[index],
      ...req.body,
      _id: req.params.courseId,
    };

    res.json(courses[index]);
  });

  app.delete("/api/courses/:courseId", async (req, res) => {
    const index = courses.findIndex(
      (course) => course._id === req.params.courseId
    );

    if (index === -1) {
      res.status(404).send("Course not found");
      return;
    }

    try {
      await CourseImage.deleteOne({
        _id: req.params.courseId,
      });
    } catch {
      res.status(500).json({
        message: "Unable to remove course image",
      });
      return;
    }

    courses.splice(index, 1);
    res.json({ message: "Course deleted" });
  });
}
