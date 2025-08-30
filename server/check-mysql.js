const mysql = require('mysql2');

// Create a connection to the MySQL server
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'poornima@123',
  database: 'maxlence'
});

console.log('Attempting to connect to MySQL...');

// Connect to MySQL
connection.connect((err) => {
  if (err) {
    console.error('❌ Error connecting to MySQL:', err);
    console.error('Error code:', err.code);
    console.error('Error number:', err.errno);
    console.error('SQL state:', err.sqlState);
    
    if (err.code === 'ECONNREFUSED') {
      console.log('\n🔍 MySQL connection was refused. This usually means:');
      console.log('1. MySQL service is not running');
      console.log('2. Incorrect port number');
      console.log('3. MySQL server is not installed');
      console.log('\nTry these steps:');
      console.log('1. Open Services (press Win+R and type "services.msc")');
      console.log('2. Look for "MySQL80" or similar MySQL service');
      console.log('3. If it\'s not running, right-click and select "Start"');
    } else if (err.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('\n🔍 Access denied. Please check:');
      console.log('1. MySQL username and password in your .env file');
      console.log('2. User permissions in MySQL');
    } else if (err.code === 'ER_BAD_DB_ERROR') {
      console.log('\n🔍 Database does not exist. Please create the database first.');
    }
    
    return;
  }
  
  console.log('✅ Successfully connected to MySQL server');
  
  // List databases
  connection.query('SHOW DATABASES', (err, results) => {
    if (err) throw err;
    
    console.log('\nAvailable databases:');
    console.log(results.map(row => row.Database).join('\n'));
    
    // Check if maxlence database exists
    const dbExists = results.some(row => row.Database === 'maxlence');
    
    if (dbExists) {
      console.log('\n✅ maxlence database exists');
      
      // Switch to maxlence database
      connection.query('USE maxlence', (err) => {
        if (err) throw err;
        
        // List tables in maxlence database
        connection.query('SHOW TABLES', (err, tables) => {
          if (err) throw err;
          
          console.log('\nTables in maxlence database:');
          console.log(tables);
          
          // Check if Users table exists
          const usersTable = tables.some(row => row.Tables_in_maxlence === 'Users');
          
          if (usersTable) {
            console.log('\n✅ Users table exists');
            
            // Check Users table structure
            connection.query('DESCRIBE Users', (err, columns) => {
              if (err) throw err;
              
              console.log('\nUsers table columns:');
              console.log(columns.map(col => col.Field).join(', '));
              
              // Check for any users with verification tokens
              connection.query(
                'SELECT COUNT(*) as count FROM Users WHERE verificationToken IS NOT NULL',
                (err, results) => {
                  if (err) throw err;
                  
                  const count = results[0].count;
                  console.log(`\nUsers with verification tokens: ${count}`);
                  
                  if (count > 0) {
                    // Show first few users with tokens
                    connection.query(
                      'SELECT id, email, isVerified, verificationToken, verificationExpires ' +
                      'FROM Users WHERE verificationToken IS NOT NULL LIMIT 3',
                      (err, users) => {
                        if (err) throw err;
                        
                        console.log('\nSample users with verification tokens:');
                        console.log(users);
                        
                        // Close the connection
                        connection.end();
                      }
                    );
                  } else {
                    // Close the connection
                    connection.end();
                  }
                }
              );
            });
          } else {
            console.log('\n❌ Users table does not exist');
            connection.end();
          }
        });
      });
    } else {
      console.log('\n❌ maxlence database does not exist');
      connection.end();
    }
  });
});

// Handle connection errors after initial connection
connection.on('error', (err) => {
  console.error('MySQL connection error:', err);
  if (err.code === 'PROTOCOL_CONNECTION_LOST') {
    console.log('Database connection was closed.');
  } else if (err.fatal) {
    console.log('Fatal database error:', err);
  }
});
