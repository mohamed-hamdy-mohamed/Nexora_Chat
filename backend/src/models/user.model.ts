import mongoose from "mongoose";
import { IUser, UserRole } from "../types/user.js";

const Schema = mongoose.Schema;

const USER_ROLES: UserRole[] = ["admin", "user"];

const userSchema = new Schema<IUser>(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 28,
    },
    usernameLower: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    message: {
      type: String,
      trim: true,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: "user",
    },
    avatarUrl: {
      type: String,
    },
    emailVerified: { type: Boolean, default: false },
  },
  { timestamps: true },
);

userSchema.pre("validate", async function () {
  if (this.isModified("username")) {
    this.usernameLower = this.username.toLowerCase();
  }
});

export default mongoose.model<IUser>("User", userSchema);
