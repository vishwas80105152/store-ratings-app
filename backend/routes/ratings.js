const express = require('express');
const db = require('../config/database');
const { authenticateToken, requireNormalUser } = require('../middleware/auth');
const { validateRatingInput } = require('../middleware/validation');

const router = express.Router();

// Submit or update rating for a store
router.post('/:storeId', authenticateToken, requireNormalUser, validateRatingInput, async (req, res) => {
  try {
    const storeId = req.params.storeId;
    const userId = req.user.id;
    const { rating } = req.body;

    // Check if store exists
    const storeResult = await db.query(
      'SELECT id FROM stores WHERE id = $1',
      [storeId]
    );

    if (storeResult.rows.length === 0) {
      return res.status(404).json({ error: 'Store not found' });
    }

    // Check if user has already rated this store
    const existingRating = await db.query(
      'SELECT id, rating FROM ratings WHERE user_id = $1 AND store_id = $2',
      [userId, storeId]
    );

    if (existingRating.rows.length > 0) {
      // Update existing rating
      await db.query(
        'UPDATE ratings SET rating = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2 AND store_id = $3',
        [rating, userId, storeId]
      );

      res.json({ 
        message: 'Rating updated successfully',
        rating: rating
      });
    } else {
      // Create new rating
      await db.query(
        'INSERT INTO ratings (user_id, store_id, rating) VALUES ($1, $2, $3)',
        [userId, storeId, rating]
      );

      res.status(201).json({ 
        message: 'Rating submitted successfully',
        rating: rating
      });
    }
  } catch (error) {
    console.error('Rating submission error:', error);
    res.status(500).json({ error: 'Failed to submit rating' });
  }
});

// Get user's rating for a specific store
router.get('/:storeId/my-rating', authenticateToken, requireNormalUser, async (req, res) => {
  try {
    const storeId = req.params.storeId;
    const userId = req.user.id;

    const result = await db.query(
      'SELECT rating, created_at, updated_at FROM ratings WHERE user_id = $1 AND store_id = $2',
      [userId, storeId]
    );

    if (result.rows.length === 0) {
      return res.json({ rating: null });
    }

    res.json({ rating: result.rows[0] });
  } catch (error) {
    console.error('Rating fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch rating' });
  }
});

// Get all ratings for a store (for store owners)
router.get('/:storeId', async (req, res) => {
  try {
    const storeId = req.params.storeId;
    const { sortBy = 'created_at', sortOrder = 'desc' } = req.query;

    // Check if store exists
    const storeResult = await db.query(
      'SELECT id FROM stores WHERE id = $1',
      [storeId]
    );

    if (storeResult.rows.length === 0) {
      return res.status(404).json({ error: 'Store not found' });
    }

    let query = `
      SELECT 
        r.id,
        r.rating,
        r.created_at,
        r.updated_at,
        u.name as user_name,
        u.email as user_email
      FROM ratings r
      JOIN users u ON r.user_id = u.id
      WHERE r.store_id = $1
    `;

    // Add sorting
    const validSortFields = ['rating', 'created_at', 'updated_at', 'user_name'];
    const validSortOrders = ['asc', 'desc'];
    
    if (validSortFields.includes(sortBy) && validSortOrders.includes(sortOrder.toLowerCase())) {
      query += ` ORDER BY ${sortBy} ${sortOrder.toUpperCase()}`;
    } else {
      query += ' ORDER BY r.created_at DESC';
    }

    const result = await db.query(query, [storeId]);

    res.json({ 
      ratings: result.rows,
      total: result.rows.length
    });
  } catch (error) {
    console.error('Ratings fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch ratings' });
  }
});

// Delete user's rating for a store
router.delete('/:storeId', authenticateToken, requireNormalUser, async (req, res) => {
  try {
    const storeId = req.params.storeId;
    const userId = req.user.id;

    // Check if rating exists
    const existingRating = await db.query(
      'SELECT id FROM ratings WHERE user_id = $1 AND store_id = $2',
      [userId, storeId]
    );

    if (existingRating.rows.length === 0) {
      return res.status(404).json({ error: 'Rating not found' });
    }

    // Delete rating
    await db.query(
      'DELETE FROM ratings WHERE user_id = $1 AND store_id = $2',
      [userId, storeId]
    );

    res.json({ message: 'Rating deleted successfully' });
  } catch (error) {
    console.error('Rating deletion error:', error);
    res.status(500).json({ error: 'Failed to delete rating' });
  }
});

// Get store statistics (for store owners)
router.get('/:storeId/stats', async (req, res) => {
  try {
    const storeId = req.params.storeId;

    const result = await db.query(`
      SELECT 
        COUNT(r.id) as total_ratings,
        COALESCE(AVG(r.rating), 0) as average_rating,
        MIN(r.rating) as min_rating,
        MAX(r.rating) as max_rating,
        COUNT(CASE WHEN r.rating = 5 THEN 1 END) as five_star_count,
        COUNT(CASE WHEN r.rating = 4 THEN 1 END) as four_star_count,
        COUNT(CASE WHEN r.rating = 3 THEN 1 END) as three_star_count,
        COUNT(CASE WHEN r.rating = 2 THEN 1 END) as two_star_count,
        COUNT(CASE WHEN r.rating = 1 THEN 1 END) as one_star_count
      FROM stores s
      LEFT JOIN ratings r ON s.id = r.store_id
      WHERE s.id = $1
      GROUP BY s.id
    `, [storeId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Store not found' });
    }

    const stats = result.rows[0];
    
    // Calculate rating distribution percentages
    const total = parseInt(stats.total_ratings);
    if (total > 0) {
      stats.five_star_percentage = Math.round((stats.five_star_count / total) * 100);
      stats.four_star_percentage = Math.round((stats.four_star_count / total) * 100);
      stats.three_star_percentage = Math.round((stats.three_star_count / total) * 100);
      stats.two_star_percentage = Math.round((stats.two_star_count / total) * 100);
      stats.one_star_percentage = Math.round((stats.one_star_count / total) * 100);
    } else {
      stats.five_star_percentage = 0;
      stats.four_star_percentage = 0;
      stats.three_star_percentage = 0;
      stats.two_star_percentage = 0;
      stats.one_star_percentage = 0;
    }

    res.json({ stats });
  } catch (error) {
    console.error('Stats fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

module.exports = router; 