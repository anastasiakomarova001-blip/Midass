const express = require('express');
const router = express.Router();

// In-memory cart storage (in production, use Redis or database)
// For simplicity, we'll use a Map keyed by session ID
const carts = new Map();

// Get cart (by session ID or user ID)
router.get('/', (req, res) => {
  const sessionId = req.headers['x-session-id'] || 'default';
  const cart = carts.get(sessionId) || [];
  res.json(cart);
});

// Add item to cart
router.post('/add', (req, res) => {
  const sessionId = req.headers['x-session-id'] || 'default';
  const { name, price, quantity = 1 } = req.body;

  if (!name || !price) {
    return res.status(400).json({ error: 'Name and price are required' });
  }

  const cart = carts.get(sessionId) || [];
  const existingItem = cart.find(item => item.name === name);

  if (existingItem) {
    existingItem.quantity += quantity;
  } else {
    cart.push({ name, price: parseFloat(price), quantity });
  }

  carts.set(sessionId, cart);
  res.json(cart);
});

// Update cart item quantity
router.put('/update', (req, res) => {
  const sessionId = req.headers['x-session-id'] || 'default';
  const { name, quantity } = req.body;

  if (!name || quantity === undefined) {
    return res.status(400).json({ error: 'Name and quantity are required' });
  }

  const cart = carts.get(sessionId) || [];
  const item = cart.find(item => item.name === name);

  if (!item) {
    return res.status(404).json({ error: 'Item not found in cart' });
  }

  if (quantity <= 0) {
    // Remove item
    const filtered = cart.filter(item => item.name !== name);
    carts.set(sessionId, filtered);
    return res.json(filtered);
  }

  item.quantity = quantity;
  carts.set(sessionId, cart);
  res.json(cart);
});

// Remove item from cart
router.delete('/remove', (req, res) => {
  const sessionId = req.headers['x-session-id'] || 'default';
  const { name } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Name is required' });
  }

  const cart = carts.get(sessionId) || [];
  const filtered = cart.filter(item => item.name !== name);
  carts.set(sessionId, filtered);
  res.json(filtered);
});

// Clear cart
router.delete('/clear', (req, res) => {
  const sessionId = req.headers['x-session-id'] || 'default';
  carts.set(sessionId, []);
  res.json({ message: 'Cart cleared' });
});

module.exports = router;







