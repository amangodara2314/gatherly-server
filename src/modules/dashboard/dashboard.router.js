import express from "express";
import dashboardController from "./dashboard.controller.js";
import authenticate from "../../middlewares/authenticate.middleware.js";

const dashboardRouter = express.Router();

dashboardRouter.get("/", authenticate, dashboardController.getDashboard);

export default dashboardRouter;
