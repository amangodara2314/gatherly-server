import mongoose from "mongoose";
import { AppError } from "../../errors/app.error.js";
import { ConflictError } from "../../errors/conflict.error.js";
import { NotFoundError } from "../../errors/not-found.error.js";
import { hashPassword } from "../../utils/password.js";
import authRepository from "./auth.repository.js";
import { createSession } from "./session.service.js";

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
    result: dbUser,
  };
}

async function login({ ipHash, userAgent, data }) {
  const { email, password } = data;

  const user = await authRepository.findUserByEmail(email, true);

  console.log("User found:", user);

  if (!user) {
    throw new NotFoundError("Invalid email or password");
  }

  const hashedPassword = hashPassword(password);

  console.log("Hashed password:", hashedPassword);

  if (user.passwordHash !== hashedPassword) {
    throw new AppError("Invalid email or password", 401);
  }
  const result = await createSession({
    userId: user._id,
    ipHash,
    userAgent,
  });

  return { ...result, message: "Login successful" };
}

export default {
  register,
  login,
};
