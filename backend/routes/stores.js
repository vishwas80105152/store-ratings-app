const express = require('express');
const db = require('../config/database');
const { authenticateToken, requireSystemAdmin } = require('../middleware/auth');
const { validateStoreInput } = require('../middleware/validation');

const router = express.Router();

// Get all stores with average rating
router.get('/', async (req, res) => {
  try {
    const { search, sortBy = 'name', sortOrder = 'asc' } = req.query;
    
    let query = `
      SELECT 
        s.id, 
        s.name, 
        s.email, 
        s.address, 
        s.created_at,
        COALESCE(AVG(r.rating), 0) as average_rating,
        COUNT(r.id) as total_ratings
      FROM stores s
      LEFT JOIN ratings r ON s.id = r.store_id
    `;

    const queryParams = [];
    let whereClause = '';

    // Add search functionality
    if (search) {
      whereClause = 'WHERE s.name ILIKE $1 OR s.address ILIKE $1';
      queryParams.push(`%${search}%`);
    }

    query += whereClause + ' GROUP BY s.id, s.name, s.email, s.address, s.created_at';

    // Add sorting
    const validSortFields = ['name', 'email', 'address', 'average_rating', 'created_at'];
    const validSortOrders = ['asc', 'desc'];
    
    if (validSortFields.includes(sortBy) && validSortOrders.includes(sortOrder.toLowerCase())) {
      query += ` ORDER BY ${sortBy} ${sortOrder.toUpperCase()}`;
    } else {
      query += ' ORDER BY s.name ASC';
    }

    const result = await db.query(query, queryParams);
    
    res.json({ 
      stores: result.rows,
      total: result.rows.length
    });
  } catch (error) {
    console.error('Stores fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch stores' });
  }
});

// Get store by ID with detailed information
router.get('/:id', async (req, res) => {
  try {
    const storeId = req.params.id;

    const result = await db.query(`
      SELECT 
        s.id, 
        s.name, 
        s.email, 
        s.address, 
        s.created_at,
        u.name as owner_name,
        u.email as owner_email,
        COALESCE(AVG(r.rating), 0) as average_rating,
        COUNT(r.id) as total_ratings
      FROM stores s
      LEFT JOIN users u ON s.owner_id = u.id
      LEFT JOIN ratings r ON s.id = r.store_id
      WHERE s.id = $1
      GROUP BY s.id, s.name, s.email, s.address, s.created_at, u.name, u.email
    `, [storeId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Store not found' });
    }

    res.json({ store: result.rows[0] });
  } catch (error) {
    console.error('Store fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch store' });
  }
});

// Create new store (System Admin only)
router.post('/', authenticateToken, requireSystemAdmin, validateStoreInput, async (req, res) => {
  try {
    const { name, email, address, ownerEmail } = req.body;

    // Check if store already exists
    const existingStore = await db.query(
      'SELECT id FROM stores WHERE email = $1',
      [email]
    );

    if (existingStore.rows.length > 0) {
      return res.status(409).json({ error: 'Store with this email already exists' });
    }

    // Find owner by email
    const ownerResult = await db.query(
      'SELECT id FROM users WHERE email = $1 AND role = $2',
      [ownerEmail, 'store_owner']
    );

    if (ownerResult.rows.length === 0) {
      return res.status(400).json({ error: 'Store owner not found or invalid role' });
    }

    const ownerId = ownerResult.rows[0].id;

    // Create store
    const result = await db.query(
      'INSERT INTO stores (name, email, address, owner_id) VALUES ($1, $2, $3, $4) RETURNING id, name, email, address, created_at',
      [name, email, address, ownerId]
    );

    res.status(201).json({
      message: 'Store created successfully',
      store: result.rows[0]
    });
  } catch (error) {
    console.error('Store creation error:', error);
    res.status(500).json({ error: 'Failed to create store' });
  }
});

// Update store (System Admin only)
router.put('/:id', authenticateToken, requireSystemAdmin, validateStoreInput, async (req, res) => {
  try {
    const storeId = req.params.id;
    const { name, email, address, ownerEmail } = req.body;

    // Check if store exists
    const existingStore = await db.query(
      'SELECT id FROM stores WHERE id = $1',
      [storeId]
    );

    if (existingStore.rows.length === 0) {
      return res.status(404).json({ error: 'Store not found' });
    }

    // Check if email is already taken by another store
    if (email) {
      const emailCheck = await db.query(
        'SELECT id FROM stores WHERE email = $1 AND id != $2',
        [email, storeId]
      );

      if (emailCheck.rows.length > 0) {
        return res.status(409).json({ error: 'Email already taken by another store' });
      }
    }

    // Find new owner if specified
    let ownerId = null;
    if (ownerEmail) {
      const ownerResult = await db.query(
        'SELECT id FROM users WHERE email = $1 AND role = $2',
        [ownerEmail, 'store_owner']
      );

      if (ownerResult.rows.length === 0) {
        return res.status(400).json({ error: 'Store owner not found or invalid role' });
      }
      ownerId = ownerResult.rows[0].id;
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

    if (ownerId) {
      updateFields.push(`owner_id = $${paramCount}`);
      values.push(ownerId);
      paramCount++;
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(storeId);
    const query = `UPDATE stores SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = $${paramCount} RETURNING id, name, email, address, updated_at`;

    const result = await db.query(query, values);

    res.json({
      message: 'Store updated successfully',
      store: result.rows[0]
    });
  } catch (error) {
    console.error('Store update error:', error);
    res.status(500).json({ error: 'Failed to update store' });
  }
});

// Delete store (System Admin only)
router.delete('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const storeId = req.params.id;

    // Check if store exists
    const existingStore = await db.query(
      'SELECT id FROM stores WHERE id = $1',
      [storeId]
    );

    if (existingStore.rows.length === 0) {
      return res.status(404).json({ error: 'Store not found' });
    }

    // Delete store (ratings will be deleted due to CASCADE)
    await db.query('DELETE FROM stores WHERE id = $1', [storeId]);

    res.json({ message: 'Store deleted successfully' });
  } catch (error) {
    console.error('Store deletion error:', error);
    res.status(500).json({ error: 'Failed to delete store' });
  }
});

module.exports = router; 