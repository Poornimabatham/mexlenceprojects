const express = require("express");
const {
  getAllUsers,
  getUserById,
  getMyProfile,
  updateProfile,
  deleteUser,
} = require("../controllers/userController");
const {
  authMiddleware,
  roleMiddleware,
} = require("../middleware/authMiddleware");
const { upload } = require("../middleware/upload");

const router = express.Router();

// Apply auth middleware to all routes
router.use(authMiddleware);

// @route   GET /api/users/me
// @desc    Get current user's profile
// @access  Private
router.get("/me", getMyProfile);

// @route   PUT /api/users/me
// @desc    Update current user's profile
// @access  Private
router.put("/me", upload.single("profileImage"), updateProfile);

// @route   GET /api/users
// @desc    Get all users (admin only)
// @access  Private/Admin
router.get("/", roleMiddleware(["admin"]), getAllUsers);

// @route   GET /api/users/:id
// @desc    Get user by ID
// @access  Private
router.get("/:id", getUserById);

// @route   DELETE /api/users/:id
// @desc    Delete user (admin only)
// @access  Private/Admin
router.delete("/:id", roleMiddleware(["admin"]), deleteUser);

module.exports = router;
