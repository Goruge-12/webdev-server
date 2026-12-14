import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {

    _id: String,
    user: { type: String, required: true },
    course: { type: String, required: true },
    
  },
  { collection: "enrollments", strict: false }
);

schema.index({ user: 1, course: 1 }, { unique: true });

export default schema;
