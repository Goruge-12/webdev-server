import "dotenv/config";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

import CourseModel from "../Kambaz/Courses/model";
import ModuleModel from "../Kambaz/Modules/model";
import AssignmentModel from "../Kambaz/Assignments/model";
import EnrollmentModel from "../Kambaz/Enrollments/model";

import courses from "../Database/courses.json";
import modules from "../Database/modules.json";
import assignments from "../Database/assignments.json";
import enrollments from "../Database/enrollments.json";

async function seedCollection(
  model: any,
  records: any[]
) {
  for (const record of records) {
    const normalized = {
      ...record,
      _id: String(record._id || randomUUID()),
    };

    if (record.course !== undefined ||
        record.courseId !== undefined) {
      normalized.course = String(
        record.course ?? record.courseId
      );
    }

    if (record.user !== undefined ||
        record.userId !== undefined) {
      normalized.user = String(
        record.user ?? record.userId
      );
    }

    const filter =
      model.modelName === "EnrollmentModel"
        ? {
            user: normalized.user,
            course: normalized.course,
          }
        : { _id: normalized._id };

    await model.updateOne(
      filter,
      { $setOnInsert: normalized },
      { upsert: true, runValidators: true }
    );
  }

  console.log(
    model.modelName,
    "documents:",
    await model.countDocuments()
  );
}

async function seed() {
  try {
    const uri = process.env.DATABASE_CONNECTION_STRING;

    if (!uri) {
      throw new Error("Missing database connection string");
    }

    await mongoose.connect(uri);

    if (mongoose.connection.name !== "kambaz_ch6") {
      throw new Error("Incorrect database");
    }

    await seedCollection(CourseModel, courses);
    await seedCollection(ModuleModel, modules);
    await seedCollection(AssignmentModel, assignments);
    await seedCollection(EnrollmentModel, enrollments);

    console.log("Kambaz database seeded successfully");
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
