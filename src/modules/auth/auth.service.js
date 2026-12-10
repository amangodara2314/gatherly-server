import mongoose from "mongoose";
import { AppError } from "../../errors/app.error.js";
import { ConflictError } from "../../errors/conflict.error.js";
import { NotFoundError } from "../../errors/not-found.error.js";
import { hashPassword } from "../../utils/password.js";
import authRepository from "./auth.repository.js";
import { createSession, revokeSession } from "./session.service.js";
import organizationRepository from "../organization/organization.repository.js";

async function register(data) {
  const { email, name, password, orgName, phone, logoUrl, description } = data;
  const role = "org";
  const existingUser = await authRepository.findUserByEmail(email);

  if (existingUser)
    throw new ConflictError("Email already exists. Try logging in");

  const hashedPassword = hashPassword(password);

  const dbData = {
    email,
    name,
    password: hashedPassword,
    orgName,
    phone,
    logoUrl,
    description,
    role,
  };

  const session = await mongoose.startSession();
  let dbUser = null;

  try {
    session.startTransaction();

    const { user } = await authRepository.createUserAndOrg(dbData, session);
    dbUser = user;
    await session.commitTransaction();
  } catch (error) {
    console.error("Error creating user and organization:", error);

    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    throw error;
  } finally {
    await session.endSession();
  }

  return {
    message: "Account successfully created. Please login to continue.",
    result: { id: dbUser._id, email: dbUser.email, role: dbUser.role },
  };
}

async function login({ ipHash, userAgent, data }) {
  const { email, password } = data;

  const user = await authRepository.findUserByEmail(email, true);

  if (!user) {
    throw new NotFoundError("Invalid email or password");
  }

  if (!user.isActive) {
    throw new AppError("Account is not active. Please contact support.", 403);
  }

  const org = await organizationRepository.findOrganizationByUserId(user._id);

  const hashedPassword = hashPassword(password);

  if (user.passwordHash !== hashedPassword) {
    throw new AppError("Invalid email or password", 401);
  }
  const result = await createSession({
    userId: user._id,
    orgId: org._id,
    role: user.role,
    ipHash,
    userAgent,
  });

  return { ...result, ...org, message: "Login successful" };
}

async function logout(sessionId) {
  await revokeSession(sessionId);
}

async function getCurrentUser(userId) {
  const [user, organization] = await Promise.all([
    authRepository.findUserById(userId),
    organizationRepository.findOrganizationByUserId(userId),
  ]);

  if (!user) {
    throw new NotFoundError("User");
  }

  return {
    user: {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      isActive: user.isActive,
    },
    organization: organization
      ? {
          id: organization._id.toString(),
          name: organization.name,
          phone: organization.phone,
          logoUrl: organization.logoUrl,
          description: organization.description,
        }
      : null,
  };
}

export default {
  register,
  login,
  logout,
  getCurrentUser,
};
