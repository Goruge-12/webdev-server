import express from "express";
import cors from "cors";
import Hello from "./Hello";
import Lab5 from "./Lab5/index";
import CoursesRoutes from "./Kambaz/CoursesRoutes";
import ModulesRoutes from "./Kambaz/ModulesRoutes";

const app = express();

app.use(cors());
app.use(express.json());

Hello(app);
Lab5(app);
CoursesRoutes(app);
ModulesRoutes(app);

const PORT = Number(process.env.PORT) || 4000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
