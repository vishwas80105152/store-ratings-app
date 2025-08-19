const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../config/database');
const { authenticateToken, requireSystemAdmin } = require('../middleware/auth');
const { validateUserInput, validateStoreInput } = require('../middleware/validation');

const router = express.Router();

// Admin dashboard statistics
router.get('/dashboard', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    // Get total counts
    const userCount = await db.query('SELECT COUNT(*) as count FROM users');
    const storeCount = await db.query('SELECT COUNT(*) as count FROM stores');
    const ratingCount = await db.query('SELECT COUNT(*) as count FROM ratings');

    // Get recent activity
    const recentUsers = await db.query(`
      SELECT id, name, email, role, created_at 
      FROM users 
      ORDER BY created_at DESC 
      LIMIT 5
    `);

    const recentStores = await db.query(`
      SELECT s.id, s.name, s.email, s.created_at, u.name as owner_name
      FROM stores s
      JOIN users u ON s.owner_id = u.id
      ORDER BY s.created_at DESC 
      LIMIT 5
    `);

    const recentRatings = await db.query(`
      SELECT r.id, r.rating, r.created_at, u.name as user_name, s.name as store_name
      FROM ratings r
      JOIN users u ON r.user_id = u.id
      JOIN stores s ON r.store_id = s.id
      ORDER BY r.created_at DESC 
      LIMIT 5
    `);

    res.json({
      statistics: {
        totalUsers: parseInt(userCount.rows[0].count),
        totalStores: parseInt(storeCount.rows[0].count),
        totalRatings: parseInt(ratingCount.rows[0].count)
      },
      recentActivity: {
        users: recentUsers.rows,
        stores: recentStores.rows,
        ratings: recentRatings.rows
      }
    });
  } catch (error) {
    console.error('Dashboard fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// Get all users with filtering and sorting
router.get('/users', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { search, role, sortBy = 'name', sortOrder = 'asc', page = 1, limit = 20 } = req.query;
    
    let query = `
      SELECT 
        u.id, 
        u.name, 
        u.email, 
        u.address, 
        u.role, 
        u.created_at,
        u.updated_at,
        CASE 
          WHEN u.role = 'store_owner' THEN (
            SELECT COALESCE(AVG(r.rating), 0)
            FROM stores s
            LEFT JOIN ratings r ON s.id = r.store_id
            WHERE s.owner_id = u.id
          )
          ELSE NULL
        END as store_rating
      FROM users u
    `;

    const queryParams = [];
    let whereClause = '';
    let paramCount = 1;

    // Add search functionality
    if (search) {
      whereClause = 'WHERE (u.name ILIKE $1 OR u.email ILIKE $1 OR u.address ILIKE $1)';
      queryParams.push(`%${search}%`);
      paramCount++;
    }

    // Add role filter
    if (role) {
      if (whereClause) {
        whereClause += ` AND u.role = $${paramCount}`;
      } else {
        whereClause = `WHERE u.role = $${paramCount}`;
      }
      queryParams.push(role);
      paramCount++;
    }

    query += whereClause + ' ORDER BY u.' + sortBy + ' ' + sortOrder.toUpperCase();

    // Add pagination
    const offset = (page - 1) * limit;
    query += ` LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    queryParams.push(parseInt(limit), offset);

    const result = await db.query(query, queryParams);

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) as count FROM users u';
    if (whereClause) {
      countQuery += ' ' + whereClause.replace(/u\./g, 'u.');
    }
    
    const countResult = await db.query(countQuery, queryParams.slice(0, -2));
    const totalCount = parseInt(countResult.rows[0].count);

    res.json({
      users: result.rows,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / limit),
        totalItems: totalCount,
        itemsPerPage: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Users fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Create new user (System Admin only)
router.post('/users', authenticateToken, requireSystemAdmin, validateUserInput, async (req, res) => {
  try {
    const { name, email, password, address, role } = req.body;

    // Validate role
    const validRoles = ['system_admin', 'normal_user', 'store_owner'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: 'Invalid role specified' });
    }

    // Check if user already exists
    const existingUser = await db.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({ error: 'User with this email already exists' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create user
    const result = await db.query(
      'INSERT INTO users (name, email, password_hash, address, role) VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, address, role, created_at',
      [name, email, passwordHash, address, role]
    );

    res.status(201).json({
      message: 'User created successfully',
      user: result.rows[0]
    });
  } catch (error) {
    console.error('User creation error:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// Update user (System Admin only)
router.put('/users/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const userId = req.params.id;
    const { name, email, address, role } = req.body;

    // Check if user exists
    const existingUser = await db.query(
      'SELECT id FROM users WHERE id = $1',
      [userId]
    );

    if (existingUser.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Validate role if provided
    if (role) {
      const validRoles = ['system_admin', 'normal_user', 'store_owner'];
      if (!validRoles.includes(role)) {
        return res.status(400).json({ error: 'Invalid role specified' });
      }
    }

    // Check if email is already taken by another user
    if (email) {
      const emailCheck = await db.query(
        'SELECT id FROM users WHERE email = $1 AND id != $2',
        [email, userId]
      );

      if (emailCheck.rows.length > 0) {
        return res.status(409).json({ error: 'Email already taken by another user' });
      }
    }

    // Build update query
    let updateFields = [];
    let values = [];
    let paramCount = 1;

    if (name) {
      updateFields.push(`name = $${paramCount}`);
      values.push(name);
      paramCount++;
    }

    if (email) {
      updateFields.push(`email = $${paramCount}`);
      values.push(email);
      paramCount++;
    }

    if (address) {
      updateFields.push(`address = $${paramCount}`);
      values.push(address);
      paramCount++;
    }

    if (role) {
      updateFields.push(`role = $${paramCount}`);
      values.push(role);
      paramCount++;
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(userId);
    const query = `UPDATE users SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = $${paramCount} RETURNING id, name, email, address, role, updated_at`;

    const result = await db.query(query, values);

    res.json({
      message: 'User updated successfully',
      user: result.rows[0]
    });
  } catch (error) {
    console.error('User update error:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// Delete user (System Admin only)
router.delete('/users/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const userId = req.params.id;

    // Check if user exists
    const existingUser = await db.query(
      'SELECT id, role FROM users WHERE id = $1',
      [userId]
    );

    if (existingUser.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Prevent admin from deleting themselves
    if (userId === req.user.id.toString()) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }

    // Delete user (stores and ratings will be deleted due to CASCADE)
    await db.query('DELETE FROM users WHERE id = $1', [userId]);

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('User deletion error:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

// Get all stores with filtering and sorting
router.get('/stores', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { search, sortBy = 'name', sortOrder = 'asc', page = 1, limit = 20 } = req.query;
    
    let query = `
      SELECT 
        s.id, 
        s.name, 
        s.email, 
        s.address, 
        s.created_at,
        s.updated_at,
        u.name as owner_name,
        u.email as owner_email,
        COALESCE(AVG(r.rating), 0) as average_rating,
        COUNT(r.id) as total_ratings
      FROM stores s
      LEFT JOIN users u ON s.owner_id = u.id
      LEFT JOIN ratings r ON s.id = r.store_id
    `;

    const queryParams = [];
    let whereClause = '';
    let paramCount = 1;

    // Add search functionality
    if (search) {
      whereClause = 'WHERE (s.name ILIKE $1 OR s.email ILIKE $1 OR s.address ILIKE $1 OR u.name ILIKE $1)';
      queryParams.push(`%${search}%`);
      paramCount++;
    }

    query += whereClause + ' GROUP BY s.id, s.name, s.email, s.address, s.created_at, s.updated_at, u.name, u.email';

    // Add sorting
    const validSortFields = ['name', 'email', 'address', 'average_rating', 'created_at', 'updated_at'];
    const validSortOrders = ['asc', 'desc'];
    
    if (validSortFields.includes(sortBy) && validSortOrders.includes(sortOrder.toLowerCase())) {
      query += ` ORDER BY ${sortBy} ${sortOrder.toUpperCase()}`;
    } else {
      query += ' ORDER BY s.name ASC';
    }

    // Add pagination
    const offset = (page - 1) * limit;
    query += ` LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    queryParams.push(parseInt(limit), offset);

    const result = await db.query(query, queryParams);

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(DISTINCT s.id) as count 
      FROM stores s
      LEFT JOIN users u ON s.owner_id = u.id
    `;
    if (whereClause) {
      countQuery += ' ' + whereClause.replace(/s\./g, 's.').replace(/u\./g, 'u.');
    }
    
    const countResult = await db.query(countQuery, queryParams.slice(0, -2));
    const totalCount = parseInt(countResult.rows[0].count);

    res.json({
      stores: result.rows,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / limit),
        totalItems: totalCount,
        itemsPerPage: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Stores fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch stores' });
  }
});

module.exports = router; 