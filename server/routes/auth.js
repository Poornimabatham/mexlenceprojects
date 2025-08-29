const express = require('express');
const { 
  register, 
  verifyEmail, 
  login, 
  refreshToken, 
  forgotPassword, 
  resetPassword,
  logout 
} = require('../controllers/authController');

const router = express.Router();

// Public routes
router.post('/register', register);
router.get('/verify-email', verifyEmail);
router.post('/login', login);
router.post('/refresh-token', refreshToken);
router.post('/forgot-password', forgotPassword);
router.put('/reset-password/:token', resetPassword);

// Protected routes (require authentication)
router.post('/logout', logout);

module.exports = router;
