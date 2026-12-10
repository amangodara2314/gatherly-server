import express from "express";
import authRouter from "./modules/auth/auth.router.js";
import eventRouter from "./modules/event/event.router.js";
import dashboardRouter from "./modules/dashboard/dashboard.router.js";
import publicEventsRouter from "./modules/public-event/public-events.router.js";

const router = express.Router();

router.use("/auth", authRouter);
router.use("/event", eventRouter);
router.use("/dashboard", dashboardRouter);
router.use("/public/event", publicEventsRouter);

export default router;
