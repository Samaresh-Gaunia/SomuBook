const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    hsnSac: {
      type: String,
      default: ""
    },

    warranty: {
      type: String,
      default: ""
    },

    quantity: {
      type: Number,
      required: true,
      min: 0.001
    },

    rate: {
      type: Number,
      required: true,
      min: 0
    },

    gstRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },

    amount: {
      type: Number,
      required: true
    },

    gstAmount: {
      type: Number,
      required: true
    }
  },
  { _id: true }
);

const paymentSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: true,
      min: 0.01
    },

    date: {
      type: Date,
      required: true,
      default: Date.now
    },

    mode: {
      type: String,
      default: "Cash"
    },

    note: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);

const challanSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Client",
      required: true
    },

    challanNumber: {
      type: String,
      required: true
    },

    financialYear: {
      type: String,
      required: true
    },

    date: {
      type: Date,
      required: true,
      default: Date.now
    },

    items: {
      type: [itemSchema],
      required: true
    },

    subtotal: {
      type: Number,
      required: true
    },

    totalGst: {
      type: Number,
      required: true
    },

    totalAmount: {
      type: Number,
      required: true
    },

    payments: {
      type: [paymentSchema],
      default: []
    },

    paidAmount: {
      type: Number,
      default: 0
    },

    pendingAmount: {
      type: Number,
      required: true
    }
  },
  {
    timestamps: true
  }
);

challanSchema.index(
  { user: 1, challanNumber: 1 },
  { unique: true }
);

module.exports = mongoose.model("Challan", challanSchema, "challan");