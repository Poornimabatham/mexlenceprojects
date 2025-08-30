const { Sequelize, QueryTypes } = require('sequelize');
const sequelize = new Sequelize({
  dialect: 'mysql',
  database: process.env.MYSQL_DB || 'maxlence',
  username: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || 'poornima@123',
  host: process.env.MYSQL_HOST || 'localhost',
  logging: false
});

async function checkTokens() {
  try {
    console.log('=== Checking verification tokens in database ===');
    
    // Find all users with verification tokens
    const users = await sequelize.query(
      `SELECT id, email, isVerified, 
              verificationToken, 
              verificationExpires,
              LENGTH(verificationToken) as tokenLength,
              status,
              createdAt,
              updatedAt
       FROM Users 
       WHERE verificationToken IS NOT NULL
       ORDER BY createdAt DESC`,
      { type: QueryTypes.SELECT }
    );

    if (users.length === 0) {
      console.log('No users with verification tokens found in the database');
      return;
    }

    console.log(`\nFound ${users.length} user(s) with verification tokens:`);
    console.log('========================================');
    
    const now = new Date();
    
    users.forEach((user, index) => {
      console.log(`\n--- User ${index + 1} ---`);
      console.log(`ID: ${user.id}`);
      console.log(`Email: ${user.email}`);
      console.log(`Status: ${user.status}`);
      console.log(`Is Verified: ${user.isVerified ? 'Yes' : 'No'}`);
      console.log(`Token Length: ${user.tokenLength} characters`);
      console.log(`Token: ${user.verificationToken}`);
      
      if (user.verificationExpires) {
        const expires = new Date(user.verificationExpires);
        const isExpired = expires < now;
        
        console.log(`Expires: ${expires}`);
        console.log(`Is Expired: ${isExpired ? 'Yes' : 'No'}`);
        
        if (isExpired) {
          console.log(`Expired ${Math.round((now - expires) / (1000 * 60))} minutes ago`);
        } else {
          console.log(`Expires in ${Math.round((expires - now) / (1000 * 60))} minutes`);
        }
      } else {
        console.log('No expiration date set');
      }
      
      console.log(`Created: ${user.createdAt}`);
      console.log(`Last Updated: ${user.updatedAt}`);
    });
    
  } catch (error) {
    console.error('Error checking tokens:', error);
  } finally {
    await sequelize.close();
  }
}

checkTokens();
