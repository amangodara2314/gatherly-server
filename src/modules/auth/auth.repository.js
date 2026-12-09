import Organization from "../../models/organization.model.js";
import User from "../../models/user.model.js";

async function createUserAndOrg(data, session) {
  if (!session)
    throw new Error("Session is required to create user and organization");
  const [user] = await User.create(
    [
      {
        name: data.name,
        email: data.email,
        passwordHash: data.password,
        role: data.role,
      },
    ],
    { session },
  );
  const [org] = await Organization.create(
    [
      {
        name: data.orgName,
        userId: user._id,
        phone: data.phone,
        logoUrl: data.logoUrl,
        description: data.description,
      },
    ],
    { session },
  );

  return { user, org };
}

async function findUserById(id) {
  return await User.findById(id);
}

async function findUserByEmail(email, selectPassword = false) {
  return await User.findOne({ email }).select(
    selectPassword ? "+passwordHash" : "",
  );
}

async function updateUserById(id, data) {
  return await User.findByIdAndUpdate(id, data);
}

export default {
  updateUserById,
  findUserByEmail,
  findUserById,
  createUserAndOrg,
};
