import mongoose from "mongoose";
const Schema = mongoose.Schema;

const sessionSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    refreshTokenHash: {
      type: String,
      required: true,
    },
    // Hash of the refresh token replaced by the current one, and when that
    // rotation happened. Used to tell overlapping tab refreshes from reuse.
    previousRefreshTokenHash: String,
    rotatedAt: Date,
    // Set the first time the current refresh token is presented; cleared on
    // every rotation. Previous-token replay is allowed only while this is unset.
    currentTokenUsedAt: Date,
    userAgent: String,
    ip: String,
    expiresAt: { type: Date, required: true },
    revokedAt: Date,
    remember: { type: Boolean, default: true },
  },
  { timestamps: true },
);

sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("Session", sessionSchema);
