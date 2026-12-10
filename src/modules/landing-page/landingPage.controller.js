import landingPageService from "./landingPage.service.js";
import { successResponse } from "../../utils/responseHelpers.js";
import { ValidationError } from "../../errors/validation.error.js";

const getLandingPage = async (req, res) => {
  const result = await landingPageService.getLandingPage(
    req.user.orgId,
    req.validated.params.id,
  );
  return successResponse(res, 200, result, "Landing page fetched successfully");
};

const updateTheme = async (req, res) => {
  const result = await landingPageService.updateTheme(
    req.user.orgId,
    req.validated.params.id,
    req.validated.body,
  );
  return successResponse(res, 200, result, "Landing page theme updated");
};

const replaceSections = async (req, res) => {
  const result = await landingPageService.replaceSections(
    req.user.orgId,
    req.validated.params.id,
    req.validated.body,
  );
  return successResponse(res, 200, result, "Landing page sections updated");
};

const updateSection = async (req, res) => {
  const { id, sectionId } = req.validated.params;
  const result = await landingPageService.updateSection(
    req.user.orgId,
    id,
    sectionId,
    req.validated.body,
  );
  return successResponse(res, 200, result, "Section updated successfully");
};

const uploadImage = async (req, res) => {
  const url = req.uploads?.url;
  if (!url) {
    throw new ValidationError('Attach an image file in the "image" field');
  }
  return successResponse(res, 201, { url }, "Image uploaded successfully");
};

export default {
  getLandingPage,
  updateTheme,
  replaceSections,
  updateSection,
  uploadImage,
};
