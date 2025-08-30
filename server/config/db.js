const { Sequelize } = require("sequelize");

const sequelize = new Sequelize(
  process.env.MYSQL_DB || 'maxlence',
  process.env.MYSQL_USER || 'root',
  process.env.MYSQL_PASSWORD || 'poornima@123',
  {
    host: process.env.MYSQL_HOST || 'localhost',
    dialect: "mysql",
    logging: true,
    define: {
      timestamps: true
    }
  }
);

// Test connection
(async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connection has been established successfully.');
    
    // Add verificationToken column if it doesn't exist
    const [results] = await sequelize.query(
      `SELECT * FROM information_schema.COLUMNS 
       WHERE TABLE_SCHEMA = '${process.env.MYSQL_DB || 'maxlence'}' 
       AND TABLE_NAME = 'Users' 
       AND COLUMN_NAME = 'verificationToken'`
    );
    
    if (results.length === 0) {
      console.log('Adding verificationToken column to Users table...');
      await sequelize.query(
        'ALTER TABLE Users ADD COLUMN verificationToken VARCHAR(255) NULL;'
      );
      console.log('Successfully added verificationToken column');
    }
    
  } catch (error) {
    console.error('Database error:', error);
  }
})();

module.exports = sequelize;
