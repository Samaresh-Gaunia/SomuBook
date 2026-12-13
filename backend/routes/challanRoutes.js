
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  createChallan,
  getChallans,
  getChallansByClient,
  getChallanById,
  addPayment,
  addItemToChallan,
  editPayment
} = require("../controllers/ChallanController");

router.post("/", protect, createChallan);
router.get("/", protect, getChallans);

// Keep this route above /:id
router.get("/client/:clientId", protect, getChallansByClient);

router.post("/:id/payment", protect, addPayment);
router.put("/:id/payment/:paymentId", protect, editPayment);
router.post("/:id/items", protect, addItemToChallan);

router.get("/:id", protect, getChallanById);

module.exports = router;
