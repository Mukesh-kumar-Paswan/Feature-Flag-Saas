const mongoose = require("mongoose");
const crypto = require("crypto");

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    environments: [
      {
        type: String,
        trim: true,
      },
    ],
    apiKey: {
      type: String,
      required: true,
      default: () => crypto.randomBytes(32).toString("hex"),
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Project", projectSchema);
