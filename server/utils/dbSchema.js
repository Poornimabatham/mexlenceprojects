async function verifySchema(sequelize) {
  try {
    console.log('Verifying database schema...');
    
    // First, check if the Users table exists
    const [tables] = await sequelize.query(
      `SHOW TABLES LIKE 'Users'`
    );
    
    if (tables.length === 0) {
      console.log('Users table does not exist. It will be created by Sequelize sync.');
      return;
    }
    
    // Get existing columns
    const [results] = await sequelize.query(
      `SHOW COLUMNS FROM Users`
    );
    
    const existingColumns = results.map(col => col.Field);
    console.log('Existing columns in Users table:', existingColumns);

    // Check and add missing columns
    const requiredColumns = [
      'email', 'password', 'profileImage', 'role', 'isVerified',
      'verificationToken', 'verificationExpires', 'resetPasswordToken',
      'resetPasswordExpires', 'lastLogin', 'status'
    ];

    for (const column of requiredColumns) {
      if (!existingColumns.includes(column)) {
        try {
          console.log(`Adding missing column: ${column}`);
          let columnDefinition = '';
          
          switch(column) {
            case 'email':
              columnDefinition = 'VARCHAR(255) NOT NULL';
              break;
            case 'password':
              columnDefinition = 'VARCHAR(255) NOT NULL';
              break;
            case 'profileImage':
              columnDefinition = 'VARCHAR(255) NULL';
              break;
            case 'role':
              columnDefinition = "ENUM('user', 'admin') DEFAULT 'user'";
              break;
            case 'isVerified':
              columnDefinition = 'TINYINT(1) DEFAULT 0';
              break;
            case 'verificationToken':
            case 'resetPasswordToken':
              columnDefinition = 'VARCHAR(255) NULL';
              break;
            case 'verificationExpires':
            case 'resetPasswordExpires':
            case 'lastLogin':
              columnDefinition = 'DATETIME NULL';
              break;
            case 'status':
              columnDefinition = "ENUM('active', 'suspended', 'deleted') DEFAULT 'active'";
              break;
            default:
              columnDefinition = 'VARCHAR(255) NULL';
          }

          await sequelize.query(`ALTER TABLE Users ADD COLUMN ${column} ${columnDefinition}`);
          console.log(`Successfully added column: ${column}`);
        } catch (error) {
          console.error(`Error adding column ${column}:`, error.message);
          // Continue with other columns even if one fails
        }
      } else {
        console.log(`Column ${column} already exists`);
      }
    }

    console.log('Schema verification complete');
  } catch (error) {
    console.error('Error verifying schema:', error);
    throw error;
  }
}

module.exports = { verifySchema };
