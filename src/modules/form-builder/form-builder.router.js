import express from "express";
import formBuilderController from "./form-builder.controller.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { updateFormFieldsRequest } from "./form-builder.validation.js";

const formBuilderRouter = express.Router({ mergeParams: true });

formBuilderRouter.put(
  "/",
  validate(updateFormFieldsRequest),
  formBuilderController.updateFormFields,
);

export default formBuilderRouter;
