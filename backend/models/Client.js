const mongoose = require("mongoose");

const clientSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    name: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },

    mobile: {
      type: String,
      trim: true,
      default: ""
    },
     

    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: ""
    },

    address: {
      type: String,
      trim: true,
      default: ""
    },

    gstin: {
      type: String,
      trim: true,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Client", clientSchema, "client");