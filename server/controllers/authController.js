const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { Op } = require("sequelize");
const User = require("../models/User");
const sendEmail = require("../utils/sendEmail");
const sequelize = require("../config/db");

// Generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || "24h" }
  );
};

// Generate refresh token
const generateRefreshToken = (user) => {
  return jwt.sign({ id: user.id }, process.env.REFRESH_TOKEN_SECRET, {
    expiresIn: "7d",
  });
};

// Generate reset token
const generateResetToken = () => {
  return crypto.randomBytes(20).toString("hex");
};

exports.register = async (req, res) => {
  try {
    const { email, password, profileImage } = req.body;

    // 1️⃣ Validate input
    if (!email || !password) {
      return res
        .status(400)
        .json({ success: false, error: "Email and password are required" });
    }

    // 2️⃣ Check if user already exists (case-insensitive)
    const existingUser = await User.findOne({
      where: { email: email.toLowerCase() },
    });
    if (existingUser) {
      return res
        .status(400)
        .json({ success: false, error: "Email already registered" });
    }

    // 3️⃣ Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4️⃣ Create user
    const newUser = await User.create({
      email: email.toLowerCase(),
      password: hashedPassword,
      profileImage: profileImage || null,
      isVerified: false,
      role: "user",
      status: "active",
    });

    // 5️⃣ Generate email verification token
    const payload = { id: newUser.id, email: newUser.email };
    const verificationToken = jwt.sign(payload, process.env.EMAIL_SECRET, {
      expiresIn: "24h",
    });

    // 6️⃣ Verification URL
    const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`;

    // 7️⃣ Send email
    await sendEmail(
      newUser.email,
      "Verify Your Email",
      `<p>Please click the link below to verify your email:</p>
       <a href="${verificationUrl}">Verify Email</a>`
    );

    res.status(201).json({
      success: true,
      message: "Registration successful. Please verify your email.",
    });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ success: false, error: "Server error" });
  }
};

exports.refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        error: "Refresh token is required",
      });
    }

    // Verify refresh token
    const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);

    // Find user
    const user = await User.findByPk(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        error: "Invalid refresh token",
      });
    }

    // Generate new tokens
    const newToken = generateToken(user);
    const newRefreshToken = generateRefreshToken(user);

    res.json({
      success: true,
      token: newToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    console.error("Refresh token error:", error);

    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        error: "Invalid refresh token",
      });
    }

    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        error: "Refresh token has expired. Please log in again.",
      });
    }

    res.status(500).json({
      success: false,
      error: "Failed to refresh token",
      ...(process.env.NODE_ENV === "development" && { details: error.message }),
    });
  }
};

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
// @access  Public
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        error: "Email is required",
      });
    }

    // Find user by email (using LIKE for case-insensitive search in MySQL)
    const user = await User.findOne({
      where: {
        email: { [Op.like]: email.toLowerCase() },
        status: "active",
      },
    });

    // If user exists, generate reset token
    if (user) {
      const resetToken = generateResetToken();
      const resetExpires = new Date();
      resetExpires.setHours(resetExpires.getHours() + 1); // 1 hour expiry

      // Update user with reset token
      user.resetPasswordToken = resetToken;
      user.resetPasswordExpires = resetExpires;
      await user.save();

      // Send password reset email
      const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;

      try {
        await sendEmail({
          to: user.email,
          subject: "Password Reset Request",
          template: "reset-password",
          context: {
            resetUrl,
            supportEmail: process.env.SUPPORT_EMAIL || "support@example.com",
            expiresIn: "24 hour",
          },
        });
      } catch (emailError) {
        console.error("Failed to send password reset email:", emailError);
        // Continue even if email sending fails
      }
    }

    // Always return success to prevent email enumeration
    res.json({
      success: true,
      message:
        "If an account with that email exists, a password reset link has been sent.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to process password reset request",
      ...(process.env.NODE_ENV === "development" && { details: error.message }),
    });
  }
};

// @desc    Reset password
// @route   POST /api/auth/reset-password
// @access  Public
exports.resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;

    // Validate input
    if (!token || !password) {
      return res.status(400).json({
        success: false,
        error: "Token and new password are required",
      });
    }

    // Find user by reset token
    const user = await User.findOne({
      where: {
        resetPasswordToken: token,
        resetPasswordExpires: { [Op.gt]: new Date() },
      },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        error: "Invalid or expired password reset token",
      });
    }

    // Update password and clear reset token
    user.password = password;
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    // Send password changed notification
    try {
      await sendEmail({
        to: user.email,
        subject: "Password Changed Successfully",
        template: "password-changed",
        context: {
          supportEmail: process.env.SUPPORT_EMAIL || "support@example.com",
        },
      });
    } catch (emailError) {
      console.error("Failed to send password changed email:", emailError);
      // Continue even if email sending fails
    }

    res.json({
      success: true,
      message: "Password has been reset successfully",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to reset password",
      ...(process.env.NODE_ENV === "development" && { details: error.message }),
    });
  }
};

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: {
        exclude: [
          "password",
          "verificationToken",
          "resetPasswordToken",
          "resetPasswordExpires",
        ],
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: "User not found",
      });
    }

    res.json({
      success: true,
      data: user.getPublicProfile(),
    });
  } catch (error) {
    console.error("Get current user error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to get current user",
      ...(process.env.NODE_ENV === "development" && { details: error.message }),
    });
  }
};

// @desc    Logout user / clear cookie
// @route   POST /api/auth/logout
// @access  Private
exports.logout = async (req, res) => {
  try {
    // In a real app, you might want to implement token blacklisting here
    // For now, we'll just clear the token cookie
    res.clearCookie("token");

    res.json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    console.error("Logout error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to logout",
      ...(process.env.NODE_ENV === "development" && { details: error.message }),
    });
  }
};

exports.verifyEmail = async (req, res) => {
  try {
    const { token } = req.query;
    if (!token) return res.status(400).json({ msg: "Token is required" });

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.EMAIL_SECRET);
    } catch (err) {
      console.error("JWT verification error:", err.message);
      return res.status(400).json({ msg: "Invalid or expired token" });
    }

    // Find user by decoded id
    const user = await User.findOne({ where: { id: decoded.id } });
    if (!user) return res.status(400).json({ msg: "User not found" });

    if (user.isVerified)
      return res.status(200).json({ msg: "Email already verified" });

    // Mark as verified
    user.isVerified = true;
    await user.save();

    res.json({ msg: "Email verified successfully. You can now log in." });
  } catch (err) {
    console.error("Email verification error:", err);
    res.status(500).json({ msg: "Something went wrong" });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ success: false, error: "Email and password are required" });
    }

    // Find user (case-insensitive)
    const user = await User.findOne({
      where: {
        email: { [Op.like]: email.toLowerCase() },
        status: "active",
      },
      attributes: [
        "id",
        "email",
        "password",
        "profileImage",
        "role",
        "isVerified",
        "lastLogin",
        "status",
        "createdAt",
        "updatedAt",
      ],
    });

    if (!user) {
      return res
        .status(401)
        .json({ success: false, error: "Invalid credentials" });
    }

    // Compare password

    const isMatch = await bcrypt.compare(password, user.password);
    console.log(password, user.password, "isMatch", isMatch);
    if (!isMatch) {
      return res
        .status(401)
        .json({ success: false, error: "Invalid credentials" });
    }

    // Check email verification
    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        error: "Please verify your email before logging in",
        requiresVerification: true,
      });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate JWT token
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });
    const refreshToken = jwt.sign(
      { id: user.id },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: "7d" }
    );

    // Return user (exclude password)
    const { password: _, ...userData } = user.toJSON();

    res.json({
      success: true,
      message: "Login successful",
      token,
      refreshToken,
      user: userData,
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ success: false, error: "Server error" });
  }
};
