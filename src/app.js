import express from "express";
import cors from "cors";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import "dotenv/config";
import router from "./router.js";
import errorMiddleware from "./middleware/error.middleware.js";
const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(morgan("dev"));

app.use(cors());

app.use("/api", router);

app.use((req, res) => {
  res.status(404).json({ message: "Route not found", success: false });
});

app.use(errorMiddleware);

export default app;
