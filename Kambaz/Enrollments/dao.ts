import model from "./model";
import UserModel from "../Users/model";
import CourseModel from "../Courses/model";
import { randomUUID } from "node:crypto";

export default function EnrollmentsDao() {
  const findAllEnrollments = () => model.find();

  const findEnrollmentsForUser = (user: string) =>
    model.find({ user });

  const findEnrollmentsForCourse = (course: string) =>
    model.find({ course });

  const enrollUserInCourse = (
    user: string,
    course: string
  ) =>
    model.findOneAndUpdate(
      { user, course },
      {
        $setOnInsert: {
          _id: randomUUID(),
          user,
          course,
        },
      },
      { upsert: true, new: true }
    );

  const unenrollUserFromCourse = (
    user: string,
    course: string
  ) => model.deleteOne({ user, course });

  const findCoursesForUser = async (user: string) => {
    const enrollments = await model.find({ user });
    const ids = enrollments.map((e) => e.course);

    return CourseModel.find({ _id: { $in: ids } });
  };

  const findUsersForCourse = async (course: string) => {
    const enrollments = await model.find({ course });
    const ids = enrollments.map((e) => e.user);

    return UserModel.find({ _id: { $in: ids } });
  };

  return {
    findAllEnrollments,
    findEnrollmentsForUser,
    findEnrollmentsForCourse,
    enrollUserInCourse,
    unenrollUserFromCourse,
    findCoursesForUser,
    findUsersForCourse,
  };
}
