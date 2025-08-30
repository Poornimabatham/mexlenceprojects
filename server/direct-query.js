const mysql = require('mysql2/promise');

async function checkVerification() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'poornima@123',
    database: 'maxlence'
  });

  try {
    console.log('\n=== Checking Verification Token in Database ===');
    
    // Check all users with verification tokens
    const [users] = await connection.execute(
      'SELECT id, email, isVerified, verificationToken, verificationExpires FROM Users WHERE verificationToken IS NOT NULL'
    );

    if (users.length === 0) {
      console.log('\n❌ No users with verification tokens found in the database');
      return;
    }

    console.log(`\n🔍 Found ${users.length} user(s) with verification tokens:`);
    
    const now = new Date();
    
    users.forEach(user => {
      console.log('\n--- User ---');
      console.log(`ID: ${user.id}`);
      console.log(`Email: ${user.email}`);
      console.log(`Is Verified: ${user.isVerified ? 'Yes' : 'No'}`);
      console.log(`Verification Token: ${user.verificationToken}`);
      
      if (user.verificationExpires) {
        const expires = new Date(user.verificationExpires);
        const isExpired = expires < now;
        console.log(`Token Expires: ${expires}`);
        console.log(`Is Token Expired? ${isExpired ? 'Yes' : 'No'}`);
        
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
    console.error('\n❌ Database error:', error.message);
  } finally {
    await connection.end();
  }
}

checkVerification();
