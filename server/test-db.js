const mysql = require('mysql2/promise');

async function testConnection() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'poornima@123',
    database: 'maxlence'
  });

  try {
    console.log('Testing database connection...');
    await connection.connect();
    console.log('✅ Successfully connected to MySQL database');

    // List all tables
    const [tables] = await connection.execute('SHOW TABLES');
    console.log('\nTables in database:');
    console.log(tables);
    
    // Check if Users table exists
    const usersTable = tables.some(row => row.Tables_in_maxlence === 'Users');
    console.log('\nUsers table exists:', usersTable);
    
    if (usersTable) {
      // Check Users table structure
      const [columns] = await connection.execute('SHOW COLUMNS FROM Users');
      console.log('\nUsers table columns:');
      console.log(columns.map(col => col.Field).join(', '));
      
      // Check for any users
      const [users] = await connection.execute('SELECT COUNT(*) as count FROM Users');
      console.log('\nTotal users in database:', users[0].count);
      
      // Check for users with verification tokens
      const [tokens] = await connection.execute(
        'SELECT COUNT(*) as count FROM Users WHERE verificationToken IS NOT NULL'
      );
      console.log('Users with verification tokens:', tokens[0].count);
      
      // Show first few users with tokens if any exist
      if (tokens[0].count > 0) {
        const [usersWithTokens] = await connection.execute(
          'SELECT id, email, isVerified, verificationToken, verificationExpires ' +
          'FROM Users WHERE verificationToken IS NOT NULL LIMIT 5'
        );
        console.log('\nSample users with verification tokens:');
        console.log(usersWithTokens);
      }
    }
    
  } catch (error) {
    console.error('❌ Database connection error:', error.message);
    console.error('Error code:', error.code);
    console.error('Error number:', error.errno);
    console.error('SQL state:', error.sqlState);
    
    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('\nAuthentication failed. Please check your username and password.');
    } else if (error.code === 'ER_BAD_DB_ERROR') {
      console.error('\nDatabase does not exist. Please create the database first.');
    } else if (error.code === 'ECONNREFUSED') {
      console.error('\nConnection refused. Is MySQL running on the specified port?');
    } else if (error.code === 'ENOTFOUND') {
      console.error('\nCannot connect to the database server. Check your hostname.');
    }
    
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nConnection closed');
    }
  }
}

testConnection();
