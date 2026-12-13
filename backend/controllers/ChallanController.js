const mongoose = require("mongoose");
const User = require("../models/User");
const Client = require("../models/Client");
const Challan = require("../models/Challan");

const getFinancialYear = (date = new Date()) => {
  const year = date.getFullYear();
  const month = date.getMonth();

  const startYear = month >= 3 ? year : year - 1;
  const endYear = startYear + 1;

  return `${String(startYear).slice(-2)}-${String(endYear).slice(-2)}`;
};

const getInitials = (name) => {
  const words = String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 1) {
    return words[0][0].toUpperCase();
  }

  return (
    words[0][0] + words[words.length - 1][0]
  ).toUpperCase();
};

const roundMoney = (number) => {
  return Math.round((number + Number.EPSILON) * 100) / 100;
};

// ==========================================
// CREATE CHALLAN
// ==========================================

const createChallan = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { client, date, items } = req.body;

    if (!client || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Select a client and add at least one item"
      });
    }

    const clientRecord = await Client.findOne({
      _id: client,
      user: req.user._id
    });

    if (!clientRecord) {
      return res.status(404).json({
        success: false,
        message: "Client not found"
      });
    }

    const challanDate = date ? new Date(date) : new Date();

    if (Number.isNaN(challanDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid challan date"
      });
    }

    const financialYear = getFinancialYear(challanDate);

    const calculatedItems = items.map((item) => {
      const quantity = Number(item.quantity);
      const rate = Number(item.rate);
      const gstRate = Number(item.gstRate || 0);

      if (
        !item.name ||
        !Number.isFinite(quantity) ||
        !Number.isFinite(rate) ||
        !Number.isFinite(gstRate) ||
        quantity <= 0 ||
        rate < 0 ||
        gstRate < 0 ||
        gstRate > 100
      ) {
        throw new Error(
          "Please check item name, quantity, rate and GST"
        );
      }

      const amount = roundMoney(quantity * rate);
      const gstAmount = roundMoney(amount * gstRate / 100);

      return {
        name: String(item.name).trim(),
        hsnSac: item.hsnSac || "",
        warranty: item.warranty || "",
        quantity,
        rate,
        gstRate,
        amount,
        gstAmount
      };
    });

    const subtotal = roundMoney(
      calculatedItems.reduce((sum, item) => sum + item.amount, 0)
    );

    const totalGst = roundMoney(
      calculatedItems.reduce((sum, item) => sum + item.gstAmount, 0)
    );

    const totalAmount = roundMoney(subtotal + totalGst);

    let challan;

    await session.withTransaction(async () => {
      const user = await User.findByIdAndUpdate(
        req.user._id,
        {
          $inc: {
            [`challanSequences.${financialYear}`]: 1
          }
        },
        {
          returnDocument: "after",
          session
        }
      );

      if (!user) {
        throw new Error("User not found");
      }

      const serial = user.challanSequences.get(financialYear);

      const challanNumber =
        `${getInitials(user.name)}/${financialYear}/${String(serial).padStart(3, "0")}`;

      const created = await Challan.create(
        [
          {
            user: user._id,
            client: clientRecord._id,
            challanNumber,
            financialYear,
            date: challanDate,
            items: calculatedItems,
            subtotal,
            totalGst,
            totalAmount,
            paidAmount: 0,
            pendingAmount: totalAmount,
            payments: []
          }
        ],
        { session }
      );

      challan = created[0];
    });

    const populated = await Challan.findById(challan._id)
      .populate("client", "name mobile email address gstin");

    return res.status(201).json({
      success: true,
      message: "Challan created successfully",
      challan: populated
    });

  } catch (error) {
    console.error("Create challan error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Could not create challan"
    });
  } finally {
    await session.endSession();
  }
};

// ==========================================
// GET ALL CHALLANS
// ==========================================

const getChallans = async (req, res) => {
  try {
    const challans = await Challan.find({
      user: req.user._id
    })
      .populate("client", "name mobile")
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      challans
    });

  } catch (error) {
    console.error("Get challans error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not fetch challans"
    });
  }
};

// ==========================================
// GET ALL CHALLANS FOR ONE CLIENT
// ==========================================

const getChallansByClient = async (req, res) => {
  try {
    const { clientId } = req.params;

    // Validate client ID
    if (!mongoose.Types.ObjectId.isValid(clientId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid client ID"
      });
    }

    // Check that this client belongs to logged-in user
    const client = await Client.findOne({
      _id: clientId,
      user: req.user._id
    });

    if (!client) {
      return res.status(404).json({
        success: false,
        message: "Client not found"
      });
    }

    // Find all challans for this client
    const challans = await Challan.find({
      user: req.user._id,
      client: clientId
    })
      .populate("client", "name mobile email address gstin")
      .sort({ createdAt: -1 });

    // Calculate client challan totals
    const totalAmount = roundMoney(
      challans.reduce(
        (sum, challan) => sum + challan.totalAmount,
        0
      )
    );

    const paidAmount = roundMoney(
      challans.reduce(
        (sum, challan) => sum + challan.paidAmount,
        0
      )
    );

    const pendingAmount = roundMoney(
      challans.reduce(
        (sum, challan) => sum + challan.pendingAmount,
        0
      )
    );

    return res.status(200).json({
      success: true,
      client,
      totalChallans: challans.length,
      totalAmount,
      paidAmount,
      pendingAmount,
      challans
    });

  } catch (error) {
    console.error("Get client challans error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch client challans"
    });
  }
};

// ==========================================
// GET ONE CHALLAN DETAILS
// ==========================================

const getChallanById = async (req, res) => {
  try {
    const challan = await Challan.findOne({
      _id: req.params.id,
      user: req.user._id
    }).populate("client", "name mobile email address gstin");

    if (!challan) {
      return res.status(404).json({
        success: false,
        message: "Challan not found"
      });
    }

    return res.json({
      success: true,
      challan
    });

  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "Invalid challan ID"
    });
  }
};

// ==========================================
// ADD PAYMENT
// ==========================================

const addPayment = async (req, res) => {
  try {
    const { amount, date, mode, note } = req.body;

    const paymentAmount = Number(amount);

    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid payment amount"
      });
    }

    const paymentDate = date ? new Date(date) : new Date();

    if (Number.isNaN(paymentDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment date"
      });
    }

    const challan = await Challan.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!challan) {
      return res.status(404).json({
        success: false,
        message: "Challan not found"
      });
    }

    if (paymentAmount > challan.pendingAmount + 0.001) {
      return res.status(400).json({
        success: false,
        message: "Payment cannot exceed pending amount"
      });
    }

    challan.payments.push({
      amount: roundMoney(paymentAmount),
      date: paymentDate,
      mode: mode || "Cash",
      note: note || ""
    });

    challan.paidAmount = roundMoney(
      challan.payments.reduce(
        (sum, payment) => sum + payment.amount,
        0
      )
    );

    challan.pendingAmount = roundMoney(
      challan.totalAmount - challan.paidAmount
    );

    await challan.save();

    const populated = await Challan.findById(challan._id)
      .populate("client", "name mobile email address gstin");

    return res.json({
      success: true,
      message: "Payment added successfully",
      challan: populated
    });

  } catch (error) {
    console.error("Payment error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Could not add payment"
    });
  }
};


// Add a new item to an already-created challan
const addItemToChallan = async (req, res) => {
  try {
    const { name, hsnSac, warranty, quantity, rate, gstRate } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: "Item name is required" });
    }

    const qty = Number(quantity);
    const itemRate = Number(rate);
    const taxRate = Number(gstRate || 0);

    if (!Number.isFinite(qty) || qty <= 0) {
      return res.status(400).json({ message: "Enter a valid quantity" });
    }

    if (!Number.isFinite(itemRate) || itemRate < 0) {
      return res.status(400).json({ message: "Enter a valid rate" });
    }

    if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {
      return res.status(400).json({ message: "Enter a valid GST rate" });
    }

    const challan = await Challan.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!challan) {
      return res.status(404).json({ message: "Challan not found" });
    }

    const amount = roundMoney(qty * itemRate);
    const gstAmount = roundMoney((amount * taxRate) / 100);

    challan.items.push({
      name: String(name).trim(),
      hsnSac: hsnSac || "",
      warranty: warranty || "",
      quantity: qty,
      rate: itemRate,
      gstRate: taxRate,
      amount,
      gstAmount
    });

    // Recalculate challan totals
    challan.subtotal = roundMoney(
      challan.items.reduce((sum, item) => sum + item.amount, 0)
    );

    challan.totalGst = roundMoney(
      challan.items.reduce((sum, item) => sum + item.gstAmount, 0)
    );

    challan.totalAmount = roundMoney(
      challan.subtotal + challan.totalGst
    );

    // Keep existing payments; only recalculate pending amount
    challan.pendingAmount = roundMoney(
      challan.totalAmount - challan.paidAmount
    );

    await challan.save();

    await challan.populate("client", "name mobile email address gstin");

    return res.status(200).json({
      success: true,
      message: "Item added to challan successfully",
      challan
    });
  } catch (error) {
    console.error("Add item error:", error);
    return res.status(500).json({
      message: "Failed to add item",
      error: error.message
    });
  }
};


// Edit an existing payment in a challan
const editPayment = async (req, res) => {
  try {
    const { amount, date, mode, note } = req.body;
    const { id, paymentId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(paymentId)) {
      return res.status(400).json({ message: "Invalid payment ID" });
    }

    const newAmount = Number(amount);
    const newDate = new Date(date);

    if (!Number.isFinite(newAmount) || newAmount <= 0) {
      return res.status(400).json({ message: "Enter a valid payment amount" });
    }

    if (!date || Number.isNaN(newDate.getTime())) {
      return res.status(400).json({ message: "Enter a valid payment date" });
    }

    const challan = await Challan.findOne({
      _id: id,
      user: req.user._id
    });

    if (!challan) {
      return res.status(404).json({ message: "Challan not found" });
    }

    const payment = challan.payments.id(paymentId);

    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }

    // Calculate the total of all other payments
    const otherPaymentsTotal = challan.payments
      .filter((entry) => entry._id.toString() !== paymentId)
      .reduce((sum, entry) => sum + Number(entry.amount || 0), 0);

    const updatedPaidAmount = roundMoney(otherPaymentsTotal + newAmount);

    if (updatedPaidAmount > challan.totalAmount) {
      return res.status(400).json({
        message: "Payment total cannot be greater than the challan amount"
      });
    }

    payment.amount = newAmount;
    payment.date = newDate;
    payment.mode = mode || "Cash";
    payment.note = note || "";

    challan.paidAmount = updatedPaidAmount;
    challan.pendingAmount = roundMoney(
      challan.totalAmount - updatedPaidAmount
    );

    await challan.save();

    await challan.populate("client", "name mobile email address gstin");

    return res.status(200).json({
      success: true,
      message: "Payment updated successfully",
      challan
    });
  } catch (error) {
    console.error("Edit payment error:", error);
    return res.status(500).json({
      message: "Failed to edit payment",
      error: error.message
    });
  }
};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
  createChallan,
  getChallans,
  getChallansByClient,
  getChallanById,
  addPayment,
  addItemToChallan,
  editPayment
};
