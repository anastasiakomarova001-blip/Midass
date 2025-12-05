const express = require('express');
const router = express.Router();
const { getDatabase } = require('../database/database');

// Get user profile by phone
router.get('/profile/:phone', (req, res) => {
  const db = getDatabase();
  const { phone } = req.params;

  db.get('SELECT * FROM users WHERE phone = ?', [phone], (err, user) => {
    if (err) {
      console.error('Error fetching user:', err);
      return res.status(500).json({ error: 'Failed to fetch user' });
    }

    if (!user) {
      // Return empty profile if user doesn't exist
      return res.json({
        name: '',
        email: '',
        phone: phone,
        address: ''
      });
    }

    res.json(user);
  });
});

// Create or update user profile
router.post('/profile', (req, res) => {
  const db = getDatabase();
  const { name, email, phone, address } = req.body;

  if (!phone) {
    return res.status(400).json({ error: 'Phone is required' });
  }

  // Check if user exists
  db.get('SELECT * FROM users WHERE phone = ?', [phone], (err, existingUser) => {
    if (err) {
      console.error('Error checking user:', err);
      return res.status(500).json({ error: 'Failed to check user' });
    }

    if (existingUser) {
      // Update existing user
      const updates = [];
      const params = [];

      if (name !== undefined) {
        updates.push('name = ?');
        params.push(name);
      }
      if (email !== undefined) {
        updates.push('email = ?');
        params.push(email);
      }
      if (address !== undefined) {
        updates.push('address = ?');
        params.push(address);
      }

      if (updates.length === 0) {
        return res.json({ message: 'No changes to update', user: existingUser });
      }

      updates.push('updated_at = CURRENT_TIMESTAMP');
      params.push(phone);

      db.run(
        `UPDATE users SET ${updates.join(', ')} WHERE phone = ?`,
        params,
        function(err) {
          if (err) {
            console.error('Error updating user:', err);
            return res.status(500).json({ error: 'Failed to update user' });
          }

          db.get('SELECT * FROM users WHERE phone = ?', [phone], (err, updatedUser) => {
            if (err) {
              return res.status(500).json({ error: 'Failed to fetch updated user' });
            }
            res.json({ message: 'User updated successfully', user: updatedUser });
          });
        }
      );
    } else {
      // Create new user
      db.run(
        `INSERT INTO users (name, email, phone, address)
         VALUES (?, ?, ?, ?)`,
        [name || null, email || null, phone, address || null],
        function(err) {
          if (err) {
            console.error('Error creating user:', err);
            return res.status(500).json({ error: 'Failed to create user' });
          }

          db.get('SELECT * FROM users WHERE id = ?', [this.lastID], (err, newUser) => {
            if (err) {
              return res.status(500).json({ error: 'Failed to fetch created user' });
            }
            res.status(201).json({ message: 'User created successfully', user: newUser });
          });
        }
      );
    }
  });
});

// Get all users (for admin)
router.get('/', (req, res) => {
  const db = getDatabase();

  db.all('SELECT * FROM users ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      console.error('Error fetching users:', err);
      return res.status(500).json({ error: 'Failed to fetch users' });
    }
    res.json(rows);
  });
});

// Get user by ID
router.get('/:id', (req, res) => {
  const db = getDatabase();
  const { id } = req.params;

  db.get('SELECT * FROM users WHERE id = ?', [id], (err, row) => {
    if (err) {
      console.error('Error fetching user:', err);
      return res.status(500).json({ error: 'Failed to fetch user' });
    }

    if (!row) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(row);
  });
});

// UPDATE - Update user by ID
router.put('/:id', (req, res) => {
  const db = getDatabase();
  const { id } = req.params;
  const { name, email, phone, address } = req.body;

  const updates = [];
  const params = [];

  if (name !== undefined) {
    updates.push('name = ?');
    params.push(name);
  }
  if (email !== undefined) {
    updates.push('email = ?');
    params.push(email);
  }
  if (phone !== undefined) {
    updates.push('phone = ?');
    params.push(phone);
  }
  if (address !== undefined) {
    updates.push('address = ?');
    params.push(address);
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  updates.push('updated_at = CURRENT_TIMESTAMP');
  params.push(id);

  db.run(
    `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
    params,
    function(err) {
      if (err) {
        console.error('Error updating user:', err);
        return res.status(500).json({ error: 'Failed to update user' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      db.get('SELECT * FROM users WHERE id = ?', [id], (err, user) => {
        if (err) {
          return res.json({ message: 'User updated successfully' });
        }
        res.json({
          message: 'User updated successfully',
          user
        });
      });
    }
  );
});

// DELETE - Delete user
router.delete('/:id', (req, res) => {
  const db = getDatabase();
  const { id } = req.params;

  db.get('SELECT * FROM users WHERE id = ?', [id], (err, user) => {
    if (err) {
      console.error('Error checking user:', err);
      return res.status(500).json({ error: 'Failed to check user' });
    }

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    db.run('DELETE FROM users WHERE id = ?', [id], function(err) {
      if (err) {
        console.error('Error deleting user:', err);
        return res.status(500).json({ error: 'Failed to delete user' });
      }

      res.json({
        message: 'User deleted successfully',
        deletedUser: user
      });
    });
  });
});

module.exports = router;

