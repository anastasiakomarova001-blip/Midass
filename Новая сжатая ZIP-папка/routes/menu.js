const express = require('express');
const router = express.Router();
const { getDatabase } = require('../database/database');

// Get all menu items (same as products)
router.get('/', (req, res) => {
  const db = getDatabase();
  const { category } = req.query;

  let query = 'SELECT * FROM products WHERE 1=1';
  const params = [];

  if (category) {
    query += ' AND category = ?';
    params.push(category);
  }

  query += ' ORDER BY category, name';

  db.all(query, params, (err, rows) => {
    if (err) {
      console.error('Error fetching menu:', err);
      return res.status(500).json({ error: 'Failed to fetch menu' });
    }
    res.json(rows);
  });
});

// Get menu item by ID
router.get('/:id', (req, res) => {
  const db = getDatabase();
  const { id } = req.params;

  db.get('SELECT * FROM products WHERE id = ?', [id], (err, row) => {
    if (err) {
      console.error('Error fetching menu item:', err);
      return res.status(500).json({ error: 'Failed to fetch menu item' });
    }

    if (!row) {
      return res.status(404).json({ error: 'Menu item not found' });
    }

    res.json(row);
  });
});

// Create new menu item
router.post('/', (req, res) => {
  const db = getDatabase();
  const { name, description, price, weight, category, image } = req.body;

  if (!name || price === undefined) {
    return res.status(400).json({ error: 'Name and price are required' });
  }

  db.run(
    `INSERT INTO products (name, description, price, weight, category, image)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [name, description || null, price, weight || null, category || null, image || null],
    function(err) {
      if (err) {
        console.error('Error creating menu item:', err);
        return res.status(500).json({ error: 'Failed to create menu item' });
      }

      res.status(201).json({
        message: 'Menu item created successfully',
        id: this.lastID
      });
    }
  );
});

// Update menu item
router.put('/:id', (req, res) => {
  const db = getDatabase();
  const { id } = req.params;
  const { name, description, price, weight, category, image } = req.body;

  const updates = [];
  const params = [];

  if (name !== undefined) {
    updates.push('name = ?');
    params.push(name);
  }
  if (description !== undefined) {
    updates.push('description = ?');
    params.push(description);
  }
  if (price !== undefined) {
    updates.push('price = ?');
    params.push(price);
  }
  if (weight !== undefined) {
    updates.push('weight = ?');
    params.push(weight);
  }
  if (category !== undefined) {
    updates.push('category = ?');
    params.push(category);
  }
  if (image !== undefined) {
    updates.push('image = ?');
    params.push(image);
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  updates.push('updated_at = CURRENT_TIMESTAMP');
  params.push(id);

  db.run(
    `UPDATE products SET ${updates.join(', ')} WHERE id = ?`,
    params,
    function(err) {
      if (err) {
        console.error('Error updating menu item:', err);
        return res.status(500).json({ error: 'Failed to update menu item' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Menu item not found' });
      }

      res.json({ message: 'Menu item updated successfully' });
    }
  );
});

// Delete menu item
router.delete('/:id', (req, res) => {
  const db = getDatabase();
  const { id } = req.params;

  db.run('DELETE FROM products WHERE id = ?', [id], function(err) {
    if (err) {
      console.error('Error deleting menu item:', err);
      return res.status(500).json({ error: 'Failed to delete menu item' });
    }

    if (this.changes === 0) {
      return res.status(404).json({ error: 'Menu item not found' });
    }

    res.json({ message: 'Menu item deleted successfully' });
  });
});

module.exports = router;







