const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const bcrypt = require("bcryptjs");

const User = sequelize.define(
  "User",
  {
    //   name: {
    //     type: DataTypes.STRING,
    //     allowNull: false,
    //     validate: {
    //       notEmpty: { msg: 'Name is required' },
    //       len: {
    //         args: [2, 50],
    //         msg: 'Name must be between 2 and 50 characters'
    //       }
    //     }
    //   },
    email: {
      type: DataTypes.STRING,
      unique: { msg: "Email already exists" },
      allowNull: false,
      validate: {
        isEmail: { msg: "Please provide a valid email" },
        notEmpty: { msg: "Email is required" },
      },
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: { msg: "Password is required" },
        len: {
          args: [6, 100],
          msg: "Password must be at least 6 characters long",
        },
      },
    },
    profileImage: {
      type: DataTypes.STRING,
      allowNull: true,
      validate: {
        isUrl: { msg: "Profile image must be a valid URL" },
      },
    },
    role: {
      type: DataTypes.ENUM("user", "admin"),
      defaultValue: "user",
      allowNull: false,
    },
    isVerified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    verificationToken: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    resetPasswordToken: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    resetPasswordExpires: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    lastLogin: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM("active", "suspended", "deleted"),
      defaultValue: "active",
    },
  },
  {
    timestamps: true,
    defaultScope: {
      attributes: {
        exclude: [
          "password",
          "verificationToken",
          "resetPasswordToken",
          "resetPasswordExpires",
        ],
      },
      where: {
        status: "active",
      },
    },
    scopes: {
      withSensitiveData: {
        attributes: {
          include: [
            "password",
            "verificationToken",
            "resetPasswordToken",
            "resetPasswordExpires",
          ],
        },
      },
      active: {
        where: { status: "active" },
      },
      admin: {
        where: { role: "admin" },
      },
      user: {
        where: { role: "user" },
      },
    },
    hooks: {
      beforeCreate: async (user) => {
        if (user.password) {
          const salt = await bcrypt.genSalt(10);
          user.password = await bcrypt.hash(user.password, salt);
        }
        // Ensure email is lowercase
        if (user.email) {
          user.email = user.email.toLowerCase().trim();
        }
      },
      beforeUpdate: async (user) => {
        if (user.changed("password")) {
          const salt = await bcrypt.genSalt(10);
          user.password = await bcrypt.hash(user.password, salt);
        }
        // Ensure email is lowercase
        if (user.changed("email") && user.email) {
          user.email = user.email.toLowerCase().trim();
        }
      },
    },
  }
);

// Instance method to check password
User.prototype.isValidPassword = async function (password) {
  return await bcrypt.compare(password, this.password);
};

// Instance method to get public profile (exclude sensitive data)
User.prototype.getPublicProfile = function () {
  const user = this.get({ plain: true });
  const publicFields = [
    "id",
    "email",
    "profileImage",
    "role",
    "isVerified",
    "lastLogin",
    "createdAt",
    "updatedAt",
  ];

  return publicFields.reduce((obj, key) => {
    if (user[key] !== undefined) {
      obj[key] = user[key];
    }
    return obj;
  }, {});
};

// Static method to find user by credentials
User.findByCredentials = async (email, password) => {
  const user = await User.scope("withSensitiveData").findOne({
    where: { email: email.toLowerCase().trim() },
  });

  if (!user) {
    throw new Error("Invalid login credentials");
  }

  const isMatch = await user.isValidPassword(password);
  if (!isMatch) {
    throw new Error("Invalid login credentials");
  }

  // Update last login time
  user.lastLogin = new Date();
  await user.save();

  return user;
};

module.exports = User;
