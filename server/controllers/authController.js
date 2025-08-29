const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const sendEmail = require("../utils/sendEmail");
const sequelize = require("../config/db");

exports.register = async (req, res) => {
  console.log("Registering user...");
  const transaction = await sequelize.transaction();
  console.log(req);
  return;
  try {
    const email = req.body.email;
    const password = req.body.password;
    const profileImage = req.body.profileImage;

    // Input validation
    if (!email || !password || !name) {
      return res
        .status(400)
        .json({ error: "Email, password, and name are required" });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ where: { email }, transaction });
    if (existingUser) {
      return res.status(400).json({ error: "Email already registered" });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await User.create(
      {
        email,
        password: hashedPassword,
        name,
        profileImage: profileImage || null,
        isVerified: false,
        verificationToken: null,
      },
      { transaction }
    );

    // Generate verification token
    const verificationToken = jwt.sign(
      { id: user.id },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );

    // Update user with verification token
    await user.update({ verificationToken }, { transaction });

    // Send verification email
    const verificationUrl = `${process.env.CLIENT_URL}/verify-email?token=${verificationToken}`;
    await sendEmail({
      to: user.email,
      subject: "Verify Your Email",
      html: `
        <h2>Welcome to Our App!</h2>
        <p>Please click the button below to verify your email address:</p>
        <a href="${verificationUrl}" style="
          display: inline-block;
          background: #4CAF50;
          color: white;
          padding: 10px 20px;
          text-decoration: none;
          border-radius: 5px;
          margin: 10px 0;
        ">Verify Email</a>
        <p>Or copy and paste this link in your browser:</p>
        <p>${verificationUrl}</p>
      `,
    });

    // Commit transaction
    await transaction.commit();

    // Return success response (don't send sensitive data)
    res.status(201).json({
      success: true,
      message:
        "Registration successful! Please check your email to verify your account.",
      userId: user.id,
    });
  } catch (error) {
    // Rollback transaction on error
    await transaction.rollback();
    console.error("Registration error:", error);

    if (error.name === "SequelizeValidationError") {
      const errors = error.errors.map((err) => ({
        field: err.path,
        message: err.message,
      }));
      return res.status(400).json({
        success: false,
        error: "Validation failed",
        details: errors,
      });
    }

    res.status(500).json({
      success: false,
      error: "Registration failed",
      message:
        process.env.NODE_ENV === "development"
          ? error.message
          : "An error occurred during registration",
    });
  }
};
//     const decoded = jwt.verify(token, process.env.EMAIL_SECRET);
//     await User.update({ isVerified: true }, { where: { id: decoded.id } });
//     res.json({ msg: "Email verified successfully." });
//   } catch {
//     res.status(400).json({ msg: "Invalid or expired token" });
//   }
// };

exports.verifyEmail = async (req, res) => {
  console.log("Verification request received:", req.query); // Add this line
  try {
    const { token } = req.query;
    console.log("Token received:", token); // Add this line

    if (!token) {
      console.log("No token provided"); // Add this line
      return res.status(400).json({ error: "No token provided" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log("Decoded token:", decoded); // Add this line

    const user = await User.findByPk(decoded.id);
    console.log("User found:", user ? user.id : "Not found"); // Add this line

    if (!user) {
      return res.status(400).json({ error: "Invalid token" });
    }

    user.isVerified = true;
    await user.save();

    console.log("Email verified successfully for user:", user.id); // Add this line
    res.status(200).json({ message: "Email verified successfully" });
  } catch (error) {
    console.error("Verification error:", error); // This should show the exact error
    res.status(400).json({
      error: "Invalid or expired token",
      details: error.message, // Add this to see the exact error
    });
  }
};
// exports.login = async (req, res) => {
//   console.log("Login request received:", req.body);
//   try {
//     const { email, password } = req.body;
//     const user = await User.findOne({ where: { email } });
//     if (!user) return res.status(400).json({ msg: "User not found" });
//     if (!user.isVerified)
//       return res.status(400).json({ msg: "Email not verified" });

//     const match = await bcrypt.compare(password, user.password);
//     if (!match) return res.status(400).json({ msg: "Invalid credentials" });

//     const accessToken = jwt.sign({ id: user.id }, process.env.JWT_SECRET, {
//       expiresIn: "15m",
//     });
//     const refreshToken = jwt.sign({ id: user.id }, process.env.JWT_REFRESH, {
//       expiresIn: "7d",
//     });

//     res.json({ accessToken, refreshToken });
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// };

exports.login = async (req, res) => {
  const { email, password } = req.body;

  // check user logic...
  const user = await User.findOne({ where: { email } });

  if (!user) return res.status(400).json({ error: "Invalid credentials" });

  // compare password...

  // 🔑 generate token with secret
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });

  res.json({ message: "Login successful", token });
};
exports.refreshToken = (req, res) => {
  try {
    const { token } = req.body;
    const decoded = jwt.verify(token, process.env.JWT_REFRESH);
    const accessToken = jwt.sign({ id: decoded.id }, process.env.JWT_SECRET, {
      expiresIn: "15m",
    });
    res.json({ accessToken });
  } catch {
    res.status(401).json({ msg: "Invalid refresh token" });
  }
};

exports.forgotPassword = async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ where: { email } });
  if (!user) return res.status(400).json({ error: "User not found" });

  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, {
    expiresIn: "15m",
  });
  const link = `${process.env.CLIENT_URL}/reset-password?token=${token}`;
  await sendEmail(
    email,
    "Password Reset",
    `<a href="${link}">Reset Password</a>`
  );

  res.json({ msg: "Password reset email sent" });
};

exports.resetPassword = async (req, res) => {
  const { token, newPassword } = req.body;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const hashed = await bcrypt.hash(newPassword, 10);
    await User.update({ password: hashed }, { where: { id: decoded.id } });
    res.json({ msg: "Password updated successfully" });
  } catch {
    res.status(400).json({ error: "Invalid or expired token" });
  }
};
