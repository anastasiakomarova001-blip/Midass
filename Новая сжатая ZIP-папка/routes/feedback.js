const express = require('express');
const router = express.Router();
const { getDatabase } = require('../database/database');

// Get all feedback (for admin)
router.get('/', (req, res) => {
  const db = getDatabase();
  const { limit, offset } = req.query;

  let query = 'SELECT * FROM feedback ORDER BY created_at DESC';
  const params = [];

  if (limit) {
    query += ' LIMIT ?';
    params.push(parseInt(limit));
    
    if (offset) {
      query += ' OFFSET ?';
      params.push(parseInt(offset));
    }
  }

  db.all(query, params, (err, rows) => {
    if (err) {
      console.error('Error fetching feedback:', err);
      return res.status(500).json({ error: 'Failed to fetch feedback' });
    }
    res.json(rows);
  });
});

// Get feedback by ID
router.get('/:id', (req, res) => {
  const db = getDatabase();
  const { id } = req.params;

  db.get('SELECT * FROM feedback WHERE id = ?', [id], (err, row) => {
    if (err) {
      console.error('Error fetching feedback:', err);
      return res.status(500).json({ error: 'Failed to fetch feedback' });
    }

    if (!row) {
      return res.status(404).json({ error: 'Feedback not found' });
    }

    res.json(row);
  });
});

// Create new feedback
router.post('/', (req, res) => {
  const db = getDatabase();
  const { email, message } = req.body;

  if (!email || !message) {
    return res.status(400).json({ error: 'Email and message are required' });
  }

  // Basic email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Invalid email format' });
  }

  db.run(
    'INSERT INTO feedback (email, message) VALUES (?, ?)',
    [email, message],
    function(err) {
      if (err) {
        console.error('Error creating feedback:', err);
        return res.status(500).json({ error: 'Failed to create feedback' });
      }

      res.status(201).json({
        message: 'Feedback submitted successfully',
        id: this.lastID
      });
    }
  );
});

// Delete feedback (for admin)
router.delete('/:id', (req, res) => {
  const db = getDatabase();
  const { id } = req.params;

  db.run('DELETE FROM feedback WHERE id = ?', [id], function(err) {
    if (err) {
      console.error('Error deleting feedback:', err);
      return res.status(500).json({ error: 'Failed to delete feedback' });
    }

    if (this.changes === 0) {
      return res.status(404).json({ error: 'Feedback not found' });
    }

    res.json({ message: 'Feedback deleted successfully' });
  });
});

module.exports = router;

