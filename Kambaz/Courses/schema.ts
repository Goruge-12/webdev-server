import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {

    _id: String,
    name: { type: String, required: true },
    number: String,
    startDate: String,
    endDate: String,
    department: String,
    credits: Number,
    description: String,
    image: String,
    published: Boolean,
    
  },
  { collection: "courses", strict: false }
);

export default schema;
