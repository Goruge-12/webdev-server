import "dotenv/config";
import mongoose from "mongoose";
import express from "express";
import cors from "cors";
import Hello from "./Hello";
import Lab5 from "./Lab5/index";
import Lab6 from "./Lab6/index";
import UserRoutes from "./Kambaz/Users/routes";
import CoursesRoutes from "./Kambaz/CoursesRoutes";
import ModulesRoutes from "./Kambaz/ModulesRoutes";
import FinalRoutes, { initializeState } from "./Kambaz/FinalRoutes";

await mongoose.connect(
  process.env.DATABASE_CONNECTION_STRING ||
  "mongodb://127.0.0.1:27017/kambaz"
);

await initializeState();

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

Hello(app);
Lab5(app);
Lab6(app);
UserRoutes(app);
FinalRoutes(app);
CoursesRoutes(app);
ModulesRoutes(app);

const PORT = Number(process.env.PORT) || 4000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
