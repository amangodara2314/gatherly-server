import express from "express";
import landingPageController from "./landingPage.controller.js";
import landingPageService from "./landingPage.service.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  acceptImages,
  storeImages,
} from "../../middlewares/upload.middleware.js";
import {
  getLandingPageRequest,
  updateThemeRequest,
  replaceSectionsRequest,
  updateSectionRequest,
  uploadImageRequest,
} from "./landingPage.validation.js";

const landingPageRouter = express.Router({ mergeParams: true });

const LANDING_IMAGES = {
  fields: { image: "url" },
  folder: (req) => `events/${req.user.orgId}/landing`,
};

const assertEventEditable = async (req, res, next) => {
  await landingPageService.assertEventEditable(
    req.user.orgId,
    req.validated.params.id,
  );
  next();
};

landingPageRouter.get(
  "/",
  validate(getLandingPageRequest),
  landingPageController.getLandingPage,
);

landingPageRouter.patch(
  "/theme",
  validate(updateThemeRequest),
  landingPageController.updateTheme,
);

landingPageRouter.put(
  "/sections",
  validate(replaceSectionsRequest),
  landingPageController.replaceSections,
);

landingPageRouter.patch(
  "/sections/:sectionId",
  validate(updateSectionRequest),
  landingPageController.updateSection,
);

landingPageRouter.post(
  "/images",
  acceptImages("image"),
  validate(uploadImageRequest),
  assertEventEditable,
  storeImages(LANDING_IMAGES),
  landingPageController.uploadImage,
);

export default landingPageRouter;
