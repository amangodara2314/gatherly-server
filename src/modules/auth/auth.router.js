import express from "express";
import authController from "./auth.controller.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  acceptImages,
  storeImages,
  cleanupUploadsOnError,
} from "../../middlewares/upload.middleware.js";
// import {
//   registerLimiter,
//   loginLimiter,
// } from "../../middlewares/rateLimit.middleware.js";
import authenticate from "../../middlewares/authenticate.middleware.js";
import { registerUserRequest, loginUserRequest } from "./auth.validation.js";

const authRouter = express.Router();

const ORG_IMAGES = {
  fields: { logo: "logoUrl" },
  folder: () => "organizations/logos",
};

authRouter.post(
  "/register",
  //   registerLimiter,
  acceptImages("logo"),
  validate(registerUserRequest),
  storeImages(ORG_IMAGES),
  authController.registerUser,
);

authRouter.post(
  "/login",
  //   loginLimiter,
  validate(loginUserRequest),
  authController.loginUser,
);

authRouter.post("/rotate-tokens", authController.rotateTokens);
authRouter.post("/logout", authenticate, authController.logoutUser);
authRouter.get("/me", authenticate, authController.getCurrentUser);

authRouter.use(cleanupUploadsOnError);

export default authRouter;
