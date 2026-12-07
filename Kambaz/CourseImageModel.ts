import mongoose from "mongoose";

const schema = new mongoose.Schema({
  _id: String,
  data: { type: String, required: true },
}, {
  versionKey: false,
  timestamps: true,
});

export default mongoose.model(
  "CourseImage",
  schema,
  "course_images"
);
