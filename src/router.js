import express from "express";
import authRouter from "./modules/auth/auth.router.js";
import eventRouter from "./modules/event/event.router.js";
import dashboardRouter from "./modules/dashboard/dashboard.router.js";
import publicEventsRouter from "./modules/public-events/public-events.router.js";
import registrationRouter from "./modules/registration/registration.router.js";

const router = express.Router();

router.use("/auth", authRouter);
router.use("/event/registration", registrationRouter);
router.use("/dashboard", dashboardRouter);
router.use("/public/event", publicEventsRouter);
router.use("/event", eventRouter);

export default router;
