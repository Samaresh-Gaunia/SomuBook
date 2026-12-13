
const Challan = require('../models/Challan');

const getDashboard = async (req, res) => {
  try {
    const userId = req.user._id;

    const result = await Challan.aggregate([
      {
        $match: {
          user: userId,
        },
      },
      {
        $addFields: {
          safePaidAmount: {
            $min: [
              { $ifNull: ['$paidAmount', 0] },
              { $ifNull: ['$totalAmount', 0] },
            ],
          },
        },
      },
      {
        $addFields: {
          pendingAmount: {
            $subtract: ['$totalAmount', '$safePaidAmount'],
          },
        },
      },
      {
        $group: {
          _id: null,
          allChallans: { $sum: 1 },
          totalPayment: { $sum: '$totalAmount' },
          clearPayment: { $sum: '$safePaidAmount' },
          pendingPayment: { $sum: '$pendingAmount' },
        },
      },
    ]);

    const summary = result[0] || {
      allChallans: 0,
      totalPayment: 0,
      clearPayment: 0,
      pendingPayment: 0,
    };

    const pendingChallans = await Challan.find({
      user: userId,
      $expr: {
        $gt: [
          '$totalAmount',
          { $ifNull: ['$paidAmount', 0] },
        ],
      },
    })
      .populate('client', 'name mobile')
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      summary,
      pendingChallans,
    });
  } catch (error) {
    console.error('Dashboard error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to load dashboard',
    });
  }
};

module.exports = { getDashboard };




// const Client = require("../models/Client");
// const Challan = require("../models/Challan");

// const getDashboard = async (req, res) => {
//   try {
//     const userId = req.user._id;

//     const totalClients = await Client.countDocuments({
//       user: userId,
//     });

//     const totalChallans = await Challan.countDocuments({
//       user: userId,
//     });

//     const result = await Challan.aggregate([
//       {
//         $match: {
//           user: userId,
//         },
//       },
//       {
//         $group: {
//           _id: null,
//           totalAmount: { $sum: "$totalAmount" },
//           paidAmount: { $sum: "$paidAmount" },
//           pendingAmount: { $sum: "$pendingAmount" },
//         },
//       },
//     ]);

//     const totals = result[0] || {
//       totalAmount: 0,
//       paidAmount: 0,
//       pendingAmount: 0,
//     };

//     res.status(200).json({
//       success: true,
//       totalClients,
//       totalChallans,
//       totalAmount: totals.totalAmount,
//       paidAmount: totals.paidAmount,
//       pendingAmount: totals.pendingAmount,
//     });
//   } catch (error) {
//     console.log("Dashboard error:", error);
//     res.status(500).json({
//       success: false,
//       message: "Unable to load dashboard",
//     });
//   }
// };

// module.exports = { getDashboard };
