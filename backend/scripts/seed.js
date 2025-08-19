const db = require('../config/database');
const bcrypt = require('bcryptjs');

const seedDatabase = async () => {
  try {
    // Create system admin user
    const adminPassword = await bcrypt.hash('Admin@123', 12);
    const adminResult = await db.query(`
      INSERT INTO users (name, email, password_hash, address, role)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (email) DO NOTHING
      RETURNING id
    `, [
      'System Administrator User',
      'admin@store-ratings.com',
      adminPassword,
      '123 Admin Street, Admin City, AC 12345',
      'system_admin'
    ]);

    console.log('System admin user created or already exists');

    // Create sample store owner
    const storeOwnerPassword = await bcrypt.hash('Owner@123', 12);
    const storeOwnerResult = await db.query(`
      INSERT INTO users (name, email, password_hash, address, role)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (email) DO NOTHING
      RETURNING id
    `, [
      'Sample Store Owner User',
      'storeowner@example.com',
      storeOwnerPassword,
      '456 Store Street, Store City, SC 67890',
      'store_owner'
    ]);

    console.log('Sample store owner created or already exists');

    // Create sample normal user
    const normalUserPassword = await bcrypt.hash('User@123', 12);
    const normalUserResult = await db.query(`
      INSERT INTO users (name, email, password_hash, address, role)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (email) DO NOTHING
      RETURNING id
    `, [
      'Sample Normal User Person',
      'user@example.com',
      normalUserPassword,
      '789 User Street, User City, UC 11111',
      'normal_user'
    ]);

    console.log('Sample normal user created or already exists');

    // Create sample stores
    if (storeOwnerResult.rows[0]) {
      await db.query(`
        INSERT INTO stores (name, email, address, owner_id)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (email) DO NOTHING
      `, [
        'Sample Electronics Store',
        'electronics@example.com',
        '123 Tech Street, Tech City, TC 22222',
        storeOwnerResult.rows[0].id
      ]);

      await db.query(`
        INSERT INTO stores (name, email, address, owner_id)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (email) DO NOTHING
      `, [
        'Sample Grocery Store',
        'grocery@example.com',
        '456 Food Street, Food City, FC 33333',
        storeOwnerResult.rows[0].id
      ]);

      console.log('Sample stores created or already exist');
    }

    // Create sample ratings
    if (normalUserResult.rows[0]) {
      const storeResult = await db.query('SELECT id FROM stores LIMIT 1');
      if (storeResult.rows[0]) {
        await db.query(`
          INSERT INTO ratings (user_id, store_id, rating)
          VALUES ($1, $2, $3)
          ON CONFLICT (user_id, store_id) DO NOTHING
        `, [
          normalUserResult.rows[0].id,
          storeResult.rows[0].id,
          4
        ]);

        console.log('Sample rating created or already exists');
      }
    }

    console.log('Database seeded successfully!');
    console.log('\nDefault login credentials:');
    console.log('System Admin: admin@store-ratings.com / Admin@123');
    console.log('Store Owner: storeowner@example.com / Owner@123');
    console.log('Normal User: user@example.com / User@123');

  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedDatabase().then(() => process.exit(0)); 