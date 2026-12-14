import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {

    _id: String,
    title: String,
    name: String,
    description: String,
    course: { type: String, required: true },
    points: Number,
    dueDate: String,
    availableDate: String,
    availableFrom: String,
    availableUntil: String,
    untilDate: String,
    published: Boolean,
    
  },
  { collection: "assignments", strict: false }
);

export default schema;
