const { Sequelize, QueryTypes } = require('sequelize');
const sequelize = new Sequelize({
  dialect: 'mysql',
  database: process.env.MYSQL_DB || 'maxlence',
  username: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || 'poornima@123',
  host: process.env.MYSQL_HOST || 'localhost',
  logging: console.log
});

async function checkUser() {
  try {
    console.log('\n=== Checking User Status ===');
    
    // Check the specific user by email
    const [user] = await sequelize.query(
      `SELECT id, email, isVerified, verificationToken, verificationExpires,
              createdAt, updatedAt
       FROM Users 
       WHERE email = 'pbatham21@gmail.com'`,
      { type: QueryTypes.SELECT }
    );

    if (!user) {
      console.log('❌ User not found');
      return;
    }

    console.log('\n✅ User found:');
    console.log(`- ID: ${user.id}`);
    console.log(`- Email: ${user.email}`);
    console.log(`- Is Verified: ${user.isVerified ? 'Yes' : 'No'}`);
    console.log(`- Verification Token: ${user.verificationToken || 'None'}`);
    console.log(`- Token Expires: ${user.verificationExpires || 'N/A'}`);
    console.log(`- Created: ${user.createdAt}`);
    console.log(`- Last Updated: ${user.updatedAt}`);

    // If not verified, let's verify the user
    if (!user.isVerified) {
      console.log('\n🔧 Attempting to verify user...');
      const [result] = await sequelize.query(
        `UPDATE Users 
         SET isVerified = 1,
             verificationToken = NULL,
             verificationExpires = NULL,
             updatedAt = NOW()
         WHERE id = ?`,
        {
          replacements: [user.id],
          type: QueryTypes.UPDATE
        }
      );
      
      console.log(`✅ Update result: ${result.affectedRows} row(s) affected`);
      
      // Verify the update
      const [updatedUser] = await sequelize.query(
        `SELECT isVerified, verificationToken 
         FROM Users 
         WHERE id = ?`,
        {
          replacements: [user.id],
          type: QueryTypes.SELECT
        }
      );
      
      console.log('\n🔍 Verification status after update:');
      console.log(`- Is Verified: ${updatedUser.isVerified ? 'Yes' : 'No'}`);
      console.log(`- Verification Token: ${updatedUser.verificationToken || 'None'}`);
    }
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    await sequelize.close();
  }
}

checkUser();
