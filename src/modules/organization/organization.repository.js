import Organization from "../../models/organization.model.js";

const findOrganizationByUserId = async (userId, select) => {
  return Organization.findOne({ userId }).select(select).lean();
};

export default {
  findOrganizationByUserId,
};
