import type { Express } from "express";
import EnrollmentsDao from "./dao";
import UserModel from "../Users/model";
import CourseModel from "../Courses/model";

export default function EnrollmentRoutes(app: Express) {
  const dao = EnrollmentsDao();

  app.get("/api/enrollments", async (req, res) => {
    res.json(await dao.findAllEnrollments());
  });

  app.get("/api/users/:uid/courses", async (req, res) => {
    res.json(await dao.findCoursesForUser(req.params.uid));
  });

  app.get("/api/users/:uid/enrollments", async (req, res) => {
    res.json(await dao.findEnrollmentsForUser(req.params.uid));
  });

  app.get("/api/courses/:cid/users", async (req, res) => {
    res.json(await dao.findUsersForCourse(req.params.cid));
  });

  app.post("/api/users/:uid/courses/:cid", async (req, res) => {
    const { uid, cid } = req.params;

    const user = await UserModel.exists({ _id: uid });
    const course = await CourseModel.exists({ _id: cid });

    if (!user || !course) {
      res.sendStatus(404);
      return;
    }

    res.json(await dao.enrollUserInCourse(uid, cid));
  });

  app.delete("/api/users/:uid/courses/:cid", async (req, res) => {
    res.json(
      await dao.unenrollUserFromCourse(
        req.params.uid,
        req.params.cid
      )
    );
  });
}
