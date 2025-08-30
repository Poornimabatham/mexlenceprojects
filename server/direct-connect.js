const mysql = require('mysql2/promise');

async function testDirectConnection() {
  const config = {
    host: 'localhost',
    user: 'root',
    password: 'poornima@123',
    database: 'maxlence',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  };

  const connection = await mysql.createConnection(config);
  
  try {
    console.log('Testing direct MySQL connection...');
    await connection.connect();
    console.log('✅ Successfully connected to MySQL!');
    
    // Test a simple query
    const [rows] = await connection.execute('SELECT 1 + 1 AS result');
    console.log('Simple query result:', rows[0].result);
    
    // Try to list tables
    try {
      const [tables] = await connection.execute('SHOW TABLES');
      console.log('\nTables in database:');
      console.table(tables);
      
      if (tables.some(t => t.Tables_in_maxlence === 'Users')) {
        console.log('\nUsers table found! Checking structure...');
        const [users] = await connection.execute('SELECT * FROM Users LIMIT 1');
        console.log('First user (if any):', users[0] || 'No users found');
      }
    } catch (err) {
      console.error('Error querying tables:', err.message);
    }
    
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    
    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('Authentication failed. Please check your username and password.');
    } else if (error.code === 'ER_BAD_DB_ERROR') {
      console.error('Database does not exist. Please create the database first.');
    } else if (error.code === 'ECONNREFUSED') {
      console.error('Connection refused. Is MySQL running on the specified port?');
    } else if (error.code === 'ENOTFOUND') {
      console.error('Cannot connect to the database server. Check your hostname.');
    }
    
    console.error('Full error details:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nConnection closed.');
    }
  }
}

testDirectConnection();
