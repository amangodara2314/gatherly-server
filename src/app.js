import "dotenv/config";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import router from "./router.js";
import errorMiddleware from "./middlewares/error.middleware.js";
import helmet from "helmet";

const app = express();

app.set("trust proxy", 1);
app.use(morgan("dev"));
app.use(helmet());
app.use(cookieParser());
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "100kb" }));

app.use("/health", (req, res) => {
  res.status(200).json({ message: "I am healthy." });
});

app.use("/api", router);

app.use((req, res) => {
  res.status(404).json({ message: "Route not found", success: false });
});

app.use(errorMiddleware);

export default app;
