import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import { IUser, PublicUser } from "../types/user.js";
import HttpError from "../utils/httpError.js";
import { createSession } from "./session.service.js";
import { Meta } from "../types/session.js";
import { HydratedDocument } from "mongoose";

const BCRYPT_SALT = 12;

const DUMMY_HASHED = bcrypt.hashSync("not-a-real-hash-password", BCRYPT_SALT);

const toPublicUser = (user: HydratedDocument<IUser>): PublicUser => ({
  id: user.id.toString(),
  username: user.username,
  email: user.email,
  role: user.role,
  avatarUrl: user.avatarUrl,
});

// Exists Email
const emailTaken = () => {
  return new HttpError(409, "E-Mail exists already.", {
    email: ["E-Mail exists already."],
  });
};

// Create User (Register)
export const register = async (
  username: string,
  email: string,
  password: string,
) => {
  if (await User.exists({ email })) {
    throw emailTaken();
  }
  const hashPassword = await bcrypt.hash(password, BCRYPT_SALT);
  try {
    const newUser = await User.create({
      username: username,
      email: email,
      password: hashPassword,
    });
    return toPublicUser(newUser);
  } catch (error: any) {
    if (error.code === 11000) {
      if (error.keyPattern?.email) throw emailTaken();
      throw new HttpError(409, "Username exists already.", {
        username: ["Username exists already."],
      });
    }
    throw error;
  }
};

// Authenticated User
export const authenticate = async (
  email: string,
  password: string,
  meta: Meta,
) => {
  const user = await User.findOne({ email }).select("+password");
  const passwordOk = await bcrypt.compare(
    password,
    user ? user.password : DUMMY_HASHED,
  );
  if (!user || !passwordOk) {
    throw new HttpError(401, "Invalid email or password.");
  }
  const tokens = await createSession(user.id, meta);
  return {
    tokens,
    user: toPublicUser(user),
  };
};

// Current User

export const getMe = async (userId: string) => {
  const user = await User.findById(userId);
  if (!user) throw new HttpError(401, "Unauthorized");
  return toPublicUser(user);
};

// Request For Reset Password
export const requestResetPassword = async () => {};

//  Reset Password
export const resetPasswordWithToken = async () => {};
