
const express = require('express');
const router = express.Router();

const {
  verifyWidgetAccessToken,
  resetPassword,
} = require('../controllers/forgotPasswordController');

// Verify MSG91 OTP Widget access token.
router.post('/verify-widget-token', verifyWidgetAccessToken);

// Save the new password.
router.post('/reset-password', resetPassword);

module.exports = router;
