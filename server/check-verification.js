const { sequelize } = require('./config/db');
const { QueryTypes } = require('sequelize');

async function checkVerification(token) {
  try {
    console.log('\n=== Checking Verification Token ===');
    console.log('Token:', token);
    console.log('Current time:', new Date().toISOString());

    // Check if token exists and get user details
    const [user] = await sequelize.query(
      `SELECT id, email, isVerified, verificationToken, verificationExpires 
       FROM Users 
       WHERE verificationToken = :token`,
      {
        replacements: { token },
        type: QueryTypes.SELECT
      }
    );

    if (!user) {
      console.log('\n❌ No user found with this verification token');
      return;
    }

    console.log('\n✅ User found:');
    console.log('User ID:', user.id);
    console.log('Email:', user.email);
    console.log('Is Verified:', user.isVerified ? 'Yes' : 'No');
    console.log('Token Expires:', user.verificationExpires);
    
    const now = new Date();
    const expires = new Date(user.verificationExpires);
    const isExpired = expires < now;
    
    console.log('\n🔍 Token Status:');
    console.log('Current Time:', now);
    console.log('Token Expires:', expires);
    console.log('Is Token Expired?', isExpired ? 'Yes' : 'No');
    
    if (isExpired) {
      console.log('\n⚠️ Token has expired. Time difference:', Math.round((now - expires) / (1000 * 60)), 'minutes');
    } else {
      console.log('\n✅ Token is still valid. Time remaining:', Math.round((expires - now) / (1000 * 60)), 'minutes');
    }
    
    // Check if user is already verified
    if (user.isVerified) {
      console.log('\nℹ️ User is already verified');
    }
    
    return user;
    
  } catch (error) {
    console.error('\n❌ Error checking verification:', error.message);
    console.error(error.stack);
  } finally {
    await sequelize.close();
  }
}

// Get token from command line argument or use the one from the email
const token = process.argv[2] || 'ed60ad8d1437205c2a07dec6ac28f13acafc84fa';
checkVerification(token);
