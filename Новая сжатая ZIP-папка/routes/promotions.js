const express = require('express');
const router = express.Router();
const { getDatabase } = require('../database/database');

// Get all promotions
router.get('/', (req, res) => {
  const db = getDatabase();
  const { status } = req.query;

  let query = 'SELECT * FROM promotions WHERE 1=1';
  const params = [];

  if (status) {
    query += ' AND status = ?';
    params.push(status);
  }

  query += ' ORDER BY created_at DESC';

  db.all(query, params, (err, rows) => {
    if (err) {
      console.error('Error fetching promotions:', err);
      return res.status(500).json({ error: 'Failed to fetch promotions' });
    }
    res.json(rows);
  });
});

// Get active promotions
router.get('/active', (req, res) => {
  const db = getDatabase();

  db.all(
    'SELECT * FROM promotions WHERE status = ? ORDER BY created_at DESC',
    ['active'],
    (err, rows) => {
      if (err) {
        console.error('Error fetching active promotions:', err);
        return res.status(500).json({ error: 'Failed to fetch promotions' });
      }
      res.json(rows);
    }
  );
});

// Get featured promotions
router.get('/featured', (req, res) => {
  const db = getDatabase();

  db.all(
    'SELECT * FROM promotions WHERE featured = 1 AND status = ? ORDER BY created_at DESC',
    ['active'],
    (err, rows) => {
      if (err) {
        console.error('Error fetching featured promotions:', err);
        return res.status(500).json({ error: 'Failed to fetch featured promotions' });
      }
      res.json(rows);
    }
  );
});

// Get promotion by ID
router.get('/:id', (req, res) => {
  const db = getDatabase();
  const { id } = req.params;

  db.get('SELECT * FROM promotions WHERE id = ?', [id], (err, row) => {
    if (err) {
      console.error('Error fetching promotion:', err);
      return res.status(500).json({ error: 'Failed to fetch promotion' });
    }

    if (!row) {
      return res.status(404).json({ error: 'Promotion not found' });
    }

    res.json(row);
  });
});

// Create new promotion
router.post('/', (req, res) => {
  const db = getDatabase();
  const { title, description, discount, status = 'active', featured = false } = req.body;

  if (!title || discount === undefined) {
    return res.status(400).json({ error: 'Title and discount are required' });
  }

  if (discount < 0 || discount > 100) {
    return res.status(400).json({ error: 'Discount must be between 0 and 100' });
  }

  db.run(
    `INSERT INTO promotions (title, description, discount, status, featured)
     VALUES (?, ?, ?, ?, ?)`,
    [title, description || null, discount, status, featured ? 1 : 0],
    function(err) {
      if (err) {
        console.error('Error creating promotion:', err);
        return res.status(500).json({ error: 'Failed to create promotion' });
      }

      res.status(201).json({
        message: 'Promotion created successfully',
        id: this.lastID
      });
    }
  );
});

// Update promotion
router.put('/:id', (req, res) => {
  const db = getDatabase();
  const { id } = req.params;
  const { title, description, discount, status, featured } = req.body;

  const updates = [];
  const params = [];

  if (title !== undefined) {
    updates.push('title = ?');
    params.push(title);
  }
  if (description !== undefined) {
    updates.push('description = ?');
    params.push(description);
  }
  if (discount !== undefined) {
    if (discount < 0 || discount > 100) {
      return res.status(400).json({ error: 'Discount must be between 0 and 100' });
    }
    updates.push('discount = ?');
    params.push(discount);
  }
  if (status !== undefined) {
    updates.push('status = ?');
    params.push(status);
  }
  if (featured !== undefined) {
    updates.push('featured = ?');
    params.push(featured ? 1 : 0);
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  updates.push('updated_at = CURRENT_TIMESTAMP');
  params.push(id);

  db.run(
    `UPDATE promotions SET ${updates.join(', ')} WHERE id = ?`,
    params,
    function(err) {
      if (err) {
        console.error('Error updating promotion:', err);
        return res.status(500).json({ error: 'Failed to update promotion' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Promotion not found' });
      }

      res.json({ message: 'Promotion updated successfully' });
    }
  );
});

// Delete promotion
router.delete('/:id', (req, res) => {
  const db = getDatabase();
  const { id } = req.params;

  db.run('DELETE FROM promotions WHERE id = ?', [id], function(err) {
    if (err) {
      console.error('Error deleting promotion:', err);
      return res.status(500).json({ error: 'Failed to delete promotion' });
    }

    if (this.changes === 0) {
      return res.status(404).json({ error: 'Promotion not found' });
    }

    res.json({ message: 'Promotion deleted successfully' });
  });
});

module.exports = router;

