import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {

    _id: String,
    name: { type: String, required: true },
    description: String,
    course: { type: String, required: true },
    lessons: [mongoose.Schema.Types.Mixed],
    
  },
  { collection: "modules", strict: false }
);

export default schema;
