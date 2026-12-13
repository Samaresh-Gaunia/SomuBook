
const axios = require('axios');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const normalizeMobile = (mobile) => {
  let number = String(mobile || '').replace(/\D/g, '');

  if (number.startsWith('91') && number.length === 12) {
    number = number.substring(2);
  }

  return number;
};

// STEP 1: Verify MSG91 Widget access token
const verifyWidgetAccessToken = async (req, res) => {
  try {
    const { accessToken } = req.body;

    if (!accessToken) {
      return res.status(400).json({
        success: false,
        message: 'Access token is required.',
      });
    }

    const authKey = process.env.MSG91_AUTH_KEY;

    if (!authKey) {
      return res.status(500).json({
        success: false,
        message: 'MSG91 is not configured.',
      });
    }

    const response = await axios.post(
      'https://api.msg91.com/api/v5/widget/verifyAccessToken',
      {
        'access-token': accessToken,
      },
      {
        headers: {
          authkey: authKey,
          'Content-Type': 'application/json',
        },
        timeout: 15000,
      }
    );

    console.log('MSG91 token verification:', {
      type: response.data?.type,
      message: response.data?.type === 'success'
        ? 'Verified'
        : 'Not verified',
    });

    if (response.data?.type !== 'success') {
      return res.status(401).json({
        success: false,
        message: 'Mobile verification failed. Please try again.',
      });
    }

    // MSG91 returns the verified mobile number in message.
    const mobile = normalizeMobile(response.data.message);

    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid verified mobile number.',
      });
    }

    // Confirm that this mobile belongs to a SomuBook user.
    const user = await User.findOne({ mobile });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No SomuBook account found for this mobile number.',
      });
    }

    // Create a short-lived token for password reset only.
    const resetToken = jwt.sign(
      {
        userId: user._id.toString(),
        purpose: 'forgot-password',
      },
      process.env.JWT_SECRET,
      {
        expiresIn: '10m',
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Mobile number verified successfully.',
      resetToken,
    });

  } catch (error) {
    console.error(
      'MSG91 Access Token Error:',
      error.response?.data || error.message
    );

    return res.status(500).json({
      success: false,
      message: 'Unable to verify mobile number right now.',
    });
  }
};


// STEP 2: Save new password
const resetPassword = async (req, res) => {
  try {
    const {
      resetToken,
      newPassword,
      confirmPassword,
    } = req.body;

    if (!resetToken || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please fill all password fields.',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must contain at least 6 characters.',
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.',
      });
    }

    let decoded;

    try {
      decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: 'Password reset session expired. Please verify your mobile again.',
      });
    }

    if (decoded.purpose !== 'forgot-password') {
      return res.status(401).json({
        success: false,
        message: 'Invalid password reset session.',
      });
    }

    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    // Hash the new password before saving.
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully. Please login.',
    });

  } catch (error) {
    console.error('Reset Password Error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to reset password.',
    });
  }
};

module.exports = {
  verifyWidgetAccessToken,
  resetPassword,
};
