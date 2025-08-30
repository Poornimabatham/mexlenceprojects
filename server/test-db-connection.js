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
    console.log('Successfully connected to MySQL database');

    // List all tables
    const [tables] = await connection.execute('SHOW TABLES');
    console.log('\nTables in database:');
    console.log(tables);
    
    // Check if Users table exists
    const usersTable = tables.some(table => table.Tables_in_maxlence === 'Users');
    console.log('\nUsers table exists:', usersTable);
    
    if (usersTable) {
      // Check Users table structure
      const [columns] = await connection.execute('SHOW COLUMNS FROM Users');
      console.log('\nUsers table columns:');
      console.log(columns.map(col => col.Field).join(', '));
    }
    
  } catch (error) {
    console.error('Database connection error:', error);
  } finally {
    await connection.end();
  }
}

testConnection();
cle