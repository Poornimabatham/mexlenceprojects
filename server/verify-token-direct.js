const { Sequelize, QueryTypes } = require('sequelize');
const sequelize = new Sequelize({
  dialect: 'mysql',
  database: 'maxlence',
  username: 'root',
  password: 'poornima@123',
  host: 'localhost',
  logging: console.log
});

const TOKEN = 'd7ce86765cdded9700c18ccc939de6ad8644d9aa';

async function verifyTokenDirectly() {
  try {
    console.log('=== Verifying Token Directly ===');
    
    // First, try to find any user with this token
    const [user] = await sequelize.query(
      `SELECT id, email, isVerified, verificationToken, verificationExpires, status
       FROM Users 
       WHERE verificationToken = :token`,
      {
        replacements: { token: TOKEN },
        type: QueryTypes.SELECT
      }
    );

    console.log('\nUser with token:', user ? 'Found' : 'Not found');
    
    if (user) {
      console.log('\nUser Details:');
      console.log('------------');
      console.log(`ID: ${user.id}`);
      console.log(`Email: ${user.email}`);
      console.log(`Status: ${user.status}`);
      console.log(`Is Verified: ${user.isVerified ? 'Yes' : 'No'}`);
      console.log(`Token: ${user.verificationToken}`);
      console.log(`Expires: ${user.verificationExpires || 'Not set'}`);
      
      // Try to verify the user
      const [result] = await sequelize.query(
        `UPDATE Users 
         SET isVerified = 1,
             verificationToken = NULL,
             verificationExpires = NULL,
             updatedAt = NOW()
         WHERE verificationToken = :token`,
        {
          replacements: { token: TOKEN },
          type: QueryTypes.UPDATE
        }
      );
      
      console.log('\nVerification result:', result > 0 ? 'Success' : 'Failed');
      if (result > 0) {
        console.log('✅ User verified successfully!');
      }
    } else {
      console.log('\nChecking for any verification tokens in the database...');
      
      const [anyToken] = await sequelize.query(
        `SELECT id, email, verificationToken, LENGTH(verificationToken) as tokenLength
         FROM Users 
         WHERE verificationToken IS NOT NULL
         LIMIT 1`,
        { type: QueryTypes.SELECT }
      );
      
      if (anyToken) {
        console.log('\nFound a user with a verification token:');
        console.log(`- User ID: ${anyToken.id}`);
        console.log(`- Email: ${anyToken.email}`);
        console.log(`- Token length: ${anyToken.tokenLength} characters`);
        console.log(`- First 10 chars: ${anyToken.verificationToken?.substring(0, 10)}...`);
      } else {
        console.log('No verification tokens found in the database');
      }
    }
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    await sequelize.close();
  }
}

verifyTokenDirectly();
