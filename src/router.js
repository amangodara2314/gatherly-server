import express from "express";
import authRouter from "./modules/auth/auth.router.js";
import eventRouter from "./modules/event/event.router.js";

const router = express.Router();

router.use("/auth", authRouter);
router.use("/event", eventRouter);

export default router;
