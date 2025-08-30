const { Sequelize } = require('sequelize');

// First connect without specifying a database
const sequelize = new Sequelize('', process.env.MYSQL_USER || 'root', process.env.MYSQL_PASSWORD || 'poornima@123', {
  host: process.env.MYSQL_HOST || 'localhost',
  dialect: 'mysql',
  logging: console.log
});

async function initializeDatabase() {
  try {
    // Create database if it doesn't exist
    await sequelize.query(`CREATE DATABASE IF NOT EXISTS ${process.env.MYSQL_DB || 'maxlence'}`);
    console.log('Database created or already exists');
    
    // Connect to the specific database
    const db = new Sequelize(
      process.env.MYSQL_DB || 'maxlence',
      process.env.MYSQL_USER || 'root',
      process.env.MYSQL_PASSWORD || 'poornima@123',
      {
        host: process.env.MYSQL_HOST || 'localhost',
        dialect: 'mysql',
        logging: console.log
      }
    );

    // Test the connection
    await db.authenticate();
    console.log('Connection to database has been established successfully.');

    // Import models to create tables
    require('./models/User');
    
    // Sync all models
    await db.sync({ alter: true });
    console.log('All models were synchronized successfully.');

    // Add verificationToken column if it doesn't exist
    const [results] = await db.query(
      `SELECT * FROM information_schema.COLUMNS 
       WHERE TABLE_SCHEMA = '${process.env.MYSQL_DB || 'maxlence'}' 
       AND TABLE_NAME = 'Users' 
       AND COLUMN_NAME = 'verificationToken'`
    );
    
    if (results.length === 0) {
      console.log('Adding verificationToken column to Users table...');
      await db.query(
        'ALTER TABLE Users ADD COLUMN verificationToken VARCHAR(255) NULL;'
      );
      console.log('Successfully added verificationToken column');
    }

    process.exit(0);
  } catch (error) {
    console.error('Unable to initialize database:', error);
    process.exit(1);
  }
}

initializeDatabase();
