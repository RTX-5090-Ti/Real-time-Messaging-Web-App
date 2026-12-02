import mongoose from "mongoose";
import { presetIds, defaultAppearance } from "../utils/appearance.js";

const appearanceSchema = new mongoose.Schema({
  type: { type: String, enum: ["preset", "custom"], required: true },
  presetId: { type: String, enum: presetIds, required() { return this.type === "preset"; } },
  hue: { type: Number, min: 0, max: 359, validate: Number.isInteger, required() { return this.type === "custom"; } },
  opacity: { type: Number, min: 20, max: 100, validate: Number.isInteger, required() { return this.type === "custom"; } },
  mode: { type: String, enum: ["light", "dark"], required() { return this.type === "custom"; } },
}, { _id: false });

const userSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, required: true },
    email: {
      type: String,
      trim: true,
      required: true,
      unique: true,
      lowercase: true,
    },
    passwordHash: { type: String, required: true },
    appearance: { type: appearanceSchema, default: defaultAppearance },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    // Danh sách bạn đã accept
    friends: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    //  Profile fields (optional)
    gender: { type: String, enum: ["male", "female"], trim: true },
    // lưu dạng string để khỏi lệch timezone: "YYYY-MM-DD"
    dob: { type: String, trim: true },
    avatar: {
      url: { type: String, trim: true },
      publicId: { type: String, trim: true },
      resourceType: { type: String, trim: true, default: "image" },
    },
  },
  { timestamps: true },
);

export default mongoose.model("User", userSchema);
