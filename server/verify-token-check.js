const { Sequelize, QueryTypes } = require('sequelize');
const sequelize = new Sequelize({
  dialect: 'mysql',
  database: process.env.MYSQL_DB || 'maxlence',
  username: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || 'poornima@123',
  host: process.env.MYSQL_HOST || 'localhost',
  logging: false
});

const TOKEN = 'a4d3837c14da3302f4e8af9e9530c5a4d4987e52';

async function checkToken() {
  try {
    console.log('=== Checking Verification Token ===');
    console.log('Token:', TOKEN);
    console.log('Current time:', new Date().toISOString());

    // Find user with this token
    const [user] = await sequelize.query(
      `SELECT id, email, isVerified, verificationToken, verificationExpires 
       FROM Users 
       WHERE verificationToken = :token`,
      {
        replacements: { token: TOKEN },
        type: QueryTypes.SELECT
      }
    );

    if (!user) {
      console.log('\n❌ No user found with this verification token');
      
      // Check if there are any users with verification tokens
      const [anyUser] = await sequelize.query(
        `SELECT id, email, verificationToken, LENGTH(verificationToken) as tokenLength,
                verificationExpires, isVerified
         FROM Users 
         WHERE verificationToken IS NOT NULL
         ORDER BY id DESC
         LIMIT 1`,
        { type: QueryTypes.SELECT }
      );
      
      if (anyUser) {
        console.log('\nFound a user with a verification token:');
        console.log(`- User ID: ${anyUser.id}`);
        console.log(`- Email: ${anyUser.email}`);
        console.log(`- Is Verified: ${anyUser.isVerified ? 'Yes' : 'No'}`);
        console.log(`- Token length: ${anyUser.verificationToken?.length || 0} characters`);
        console.log(`- Token: ${anyUser.verificationToken}`);
        
        if (anyUser.verificationExpires) {
          const expires = new Date(anyUser.verificationExpires);
          const now = new Date();
          const isExpired = expires < now;
          
          console.log(`- Token Expires: ${expires.toISOString()}`);
          console.log(`- Is Expired: ${isExpired ? 'Yes' : 'No'}`);
          
          if (isExpired) {
            console.log(`- Expired ${Math.round((now - expires) / (1000 * 60))} minutes ago`);
          } else {
            console.log(`- Expires in ${Math.round((expires - now) / (1000 * 60))} minutes`);
          }
        } else {
          console.log('- No expiration date set for token');
        }
      } else {
        console.log('No users with verification tokens found in the database');
      }
      
      return;
    }

    console.log('\n✅ User found:');
    console.log(`- ID: ${user.id}`);
    console.log(`- Email: ${user.email}`);
    console.log(`- Is Verified: ${user.isVerified ? 'Yes' : 'No'}`);
    
    const now = new Date();
    const expires = new Date(user.verificationExpires);
    const isExpired = expires < now;
    
    console.log('\n🔍 Token Status:');
    console.log(`- Token: ${user.verificationToken}`);
    console.log(`- Expires: ${expires.toISOString()}`);
    console.log(`- Is Expired: ${isExpired ? 'Yes' : 'No'}`);
    
    if (isExpired) {
      console.log(`- Expired ${Math.round((now - expires) / (1000 * 60))} minutes ago`);
    } else {
      console.log(`- Expires in ${Math.round((expires - now) / (1000 * 60))} minutes`);
    }
    
    // Try to verify the user
    if (!user.isVerified) {
      console.log('\n🔧 Attempting to verify user...');
      try {
        const [result] = await sequelize.query(
          `UPDATE Users 
           SET isVerified = 1,
               verificationToken = NULL,
               verificationExpires = NULL,
               updatedAt = NOW()
           WHERE id = :userId`,
          {
            replacements: { userId: user.id },
            type: QueryTypes.UPDATE
          }
        );
        
        console.log(`✅ Verification successful! Rows affected: ${result}`);
      } catch (error) {
        console.error('❌ Error verifying user:', error.message);
      }
    }
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    await sequelize.close();
  }
}

checkToken();
