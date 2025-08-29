'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      // Add new columns if they don't exist
      await queryInterface.addColumn('Users', 'name', {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: ''
      }, { transaction });

      await queryInterface.addColumn('Users', 'verificationToken', {
        type: Sequelize.STRING,
        allowNull: true
      }, { transaction });

      await queryInterface.addColumn('Users', 'passwordResetToken', {
        type: Sequelize.STRING,
        allowNull: true
      }, { transaction });

      await queryInterface.addColumn('Users', 'passwordResetExpires', {
        type: Sequelize.DATE,
        allowNull: true
      }, { transaction });

      await queryInterface.addColumn('Users', 'lastLogin', {
        type: Sequelize.DATE,
        allowNull: true
      }, { transaction });

      // Update existing users to have a default name
      await queryInterface.sequelize.query(
        `UPDATE "Users" SET name = split_part(email, '@', 1) WHERE name IS NULL OR name = ''`,
        { transaction }
      );

      // Add index for better query performance
      await queryInterface.addIndex('Users', ['email'], {
        unique: true,
        transaction
      });

      await queryInterface.addIndex('Users', ['verificationToken'], {
        transaction
      });

      await queryInterface.addIndex('Users', ['passwordResetToken'], {
        transaction
      });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      await queryInterface.removeColumn('Users', 'name', { transaction });
      await queryInterface.removeColumn('Users', 'verificationToken', { transaction });
      await queryInterface.removeColumn('Users', 'passwordResetToken', { transaction });
      await queryInterface.removeColumn('Users', 'passwordResetExpires', { transaction });
      await queryInterface.removeColumn('Users', 'lastLogin', { transaction });
      
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
};
