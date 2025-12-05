const express = require('express');
const router = express.Router();
const { getDatabase } = require('../database/database');

// Get all products
router.get('/', (req, res) => {
  const db = getDatabase();
  const { category, search } = req.query;

  let query = 'SELECT * FROM products WHERE 1=1';
  const params = [];

  if (category) {
    query += ' AND category = ?';
    params.push(category);
  }

  if (search) {
    query += ' AND name LIKE ?';
    params.push(`%${search}%`);
  }

  query += ' ORDER BY created_at DESC';

  db.all(query, params, (err, rows) => {
    if (err) {
      console.error('Error fetching products:', err);
      return res.status(500).json({ error: 'Failed to fetch products' });
    }
    res.json(rows);
  });
});

// Get product by ID
router.get('/:id', (req, res) => {
  const db = getDatabase();
  const { id } = req.params;

  db.get('SELECT * FROM products WHERE id = ?', [id], (err, row) => {
    if (err) {
      console.error('Error fetching product:', err);
      return res.status(500).json({ error: 'Failed to fetch product' });
    }

    if (!row) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json(row);
  });
});

// Search products
router.get('/search/:query', (req, res) => {
  const db = getDatabase();
  const { query } = req.params;

  db.all(
    'SELECT * FROM products WHERE name LIKE ? OR description LIKE ? ORDER BY name',
    [`%${query}%`, `%${query}%`],
    (err, rows) => {
      if (err) {
        console.error('Error searching products:', err);
        return res.status(500).json({ error: 'Failed to search products' });
      }
      res.json(rows);
    }
  );
});

// CREATE - Create new product
router.post('/', (req, res) => {
  const db = getDatabase();
  const { name, description, price, weight, category, image } = req.body;

  if (!name || price === undefined) {
    return res.status(400).json({ error: 'Name and price are required' });
  }

  if (price < 0) {
    return res.status(400).json({ error: 'Price must be positive' });
  }

  db.run(
    `INSERT INTO products (name, description, price, weight, category, image)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [name, description || null, price, weight || null, category || null, image || null],
    function(err) {
      if (err) {
        console.error('Error creating product:', err);
        return res.status(500).json({ error: 'Failed to create product' });
      }

      // Return created product
      db.get('SELECT * FROM products WHERE id = ?', [this.lastID], (err, product) => {
        if (err) {
          return res.status(201).json({
            message: 'Product created successfully',
            id: this.lastID
          });
        }
        res.status(201).json({
          message: 'Product created successfully',
          product
        });
      });
    }
  );
});

// UPDATE - Update product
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
    if (price < 0) {
      return res.status(400).json({ error: 'Price must be positive' });
    }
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
        console.error('Error updating product:', err);
        return res.status(500).json({ error: 'Failed to update product' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Product not found' });
      }

      // Return updated product
      db.get('SELECT * FROM products WHERE id = ?', [id], (err, product) => {
        if (err) {
          return res.json({ message: 'Product updated successfully' });
        }
        res.json({
          message: 'Product updated successfully',
          product
        });
      });
    }
  );
});

// DELETE - Delete product
router.delete('/:id', (req, res) => {
  const db = getDatabase();
  const { id } = req.params;

  // Check if product exists
  db.get('SELECT * FROM products WHERE id = ?', [id], (err, product) => {
    if (err) {
      console.error('Error checking product:', err);
      return res.status(500).json({ error: 'Failed to check product' });
    }

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    db.run('DELETE FROM products WHERE id = ?', [id], function(err) {
      if (err) {
        console.error('Error deleting product:', err);
        return res.status(500).json({ error: 'Failed to delete product' });
      }

      res.json({
        message: 'Product deleted successfully',
        deletedProduct: product
      });
    });
  });
});

// Get products by category
router.get('/category/:category', (req, res) => {
  const db = getDatabase();
  const { category } = req.params;

  db.all(
    'SELECT * FROM products WHERE category = ? ORDER BY name',
    [category],
    (err, rows) => {
      if (err) {
        console.error('Error fetching products by category:', err);
        return res.status(500).json({ error: 'Failed to fetch products' });
      }
      res.json(rows);
    }
  );
});

// Get all categories
router.get('/categories/list', (req, res) => {
  const db = getDatabase();

  db.all(
    'SELECT DISTINCT category FROM products WHERE category IS NOT NULL ORDER BY category',
    [],
    (err, rows) => {
      if (err) {
        console.error('Error fetching categories:', err);
        return res.status(500).json({ error: 'Failed to fetch categories' });
      }
      res.json(rows.map(row => row.category));
    }
  );
});

module.exports = router;

