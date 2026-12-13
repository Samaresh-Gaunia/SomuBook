
const express = require('express');
const router = express.Router();

const {
  registerUser,
  loginUser,
  profile,
} = require('../controllers/authController');

const { protect } = require('../middleware/authMiddleware');

// Register
router.post('/register', registerUser);

// Login
router.post('/login', loginUser);

// Get logged-in user profile
router.get('/profile', protect, profile);

module.exports = router;
