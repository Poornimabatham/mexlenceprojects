const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkToken() {
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST || 'localhost',
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || 'poornima@123',
    database: process.env.MYSQL_DB || 'maxlence'
  });

  try {
    console.log('Connected to MySQL database');
    
    // Check if Users table exists
    const [tables] = await connection.execute(
      "SHOW TABLES LIKE 'Users'"
    );
    
    if (tables.length === 0) {
      console.log('Users table does not exist');
      return;
    }
    
    console.log('Users table exists, checking for verification tokens...');
    
    // Check all users with verification tokens
    const [users] = await connection.execute(
      'SELECT id, email, isVerified, verificationToken, verificationExpires FROM Users WHERE verificationToken IS NOT NULL'
    );
    
    if (users.length === 0) {
      console.log('No users with verification tokens found');
      return;
    }
    
    console.log(`\nFound ${users.length} user(s) with verification tokens:`);
    console.log('========================================');
    
    const now = new Date();
    
    users.forEach(user => {
      console.log('\nUser ID:', user.id);
      console.log('Email:', user.email);
      console.log('Is Verified:', user.isVerified ? 'Yes' : 'No');
      console.log('Verification Token:', user.verificationToken);
      
      if (user.verificationExpires) {
        const expires = new Date(user.verificationExpires);
        const isExpired = expires < now;
        console.log('Token Expires:', expires);
        console.log('Is Token Expired?', isExpired ? 'Yes' : 'No');
        
        if (isExpired) {
          console.log(`Token expired ${Math.round((now - expires) / (1000 * 60))} minutes ago`);
        } else {
          console.log(`Token expires in ${Math.round((expires - now) / (1000 * 60))} minutes`);
        }
      } else {
        console.log('No expiration date set for token');
      }
    });
    
  } catch (error) {
    console.error('Error:', error.message);
    console.error('Make sure MySQL server is running and the credentials are correct');
  } finally {
    await connection.end();
  }
}

checkToken();
