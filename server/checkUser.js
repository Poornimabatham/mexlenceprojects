const { Sequelize } = require('sequelize');

async function checkUser() {
  try {
    const sequelize = new Sequelize('maxlence', 'root', 'poornima@123', {
      host: 'localhost',
      dialect: 'mysql',
      logging: console.log
    });

    await sequelize.authenticate();
    console.log('Connection has been established successfully.');

    const [results] = await sequelize.query(
      'SELECT id, email, isVerified, verificationToken, verificationExpires, status FROM Users WHERE email = ?',
      {
        replacements: ['pbatham21@gmail.com'],
        type: sequelize.QueryTypes.SELECT
      }
    );

    console.log('User data:', results || 'No user found');
    
    if (results) {
      console.log('\nVerification Status:');
      console.log('-------------------');
      console.log('Email:', results.email);
      console.log('Is Verified:', results.isVerified);
      console.log('Verification Token:', results.verificationToken);
      console.log('Token Expires:', results.verificationExpires);
      console.log('Current Time:', new Date());
      console.log('Token is', new Date() > new Date(results.verificationExpires) ? 'EXPIRED' : 'VALID');
    }

    await sequelize.close();
  } catch (error) {
    console.error('Error:', error);
  }
}

checkUser();
