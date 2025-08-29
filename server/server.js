require("dotenv").config();
const express = require("express");
const sequelize = require("./config/db");
const authRoutes = require("./routes/auth");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json()); // <-- VERY IMPORTANT (for JSON requests)
app.use(express.urlencoded({ extended: true })); // <-- (f

app.use("/api/auth", authRoutes);

sequelize.sync().then(() => {
  app.listen(5000, () =>
    console.log("Server running on http://localhost:5000")
  );
});
