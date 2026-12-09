import express from "express";
import cors from "cors";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import "dotenv/config";
const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(morgan("dev"));

app.use(cors());

app.use((req, res) => {
  res.status(404).json({ message: "Route not found", success: false });
});

export default app;
