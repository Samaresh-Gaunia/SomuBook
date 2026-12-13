
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Not authorized. Please login.',
      });
    }

    const token = authHeader.split(' ')[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({
        message: 'User not found. Please login again.',
      });
    }

    // Attach logged-in user to request
    req.user = user;

    next();
  } catch (error) {
    console.log('Authentication error:', error.message);

    return res.status(401).json({
      message: 'Invalid or expired token. Please login again.',
    });
  }
};

module.exports = { protect };
