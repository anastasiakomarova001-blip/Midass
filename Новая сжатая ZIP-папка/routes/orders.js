const express = require('express');
const router = express.Router();
const { getDatabase } = require('../database/database');

// Get all orders (for admin)
router.get('/', (req, res) => {
  const db = getDatabase();
  const { status } = req.query;

  let query = `
    SELECT o.*, 
           GROUP_CONCAT(oi.product_name || ' x' || oi.quantity) as items_summary
    FROM orders o
    LEFT JOIN order_items oi ON o.order_id = oi.order_id
  `;

  const params = [];

  if (status && status !== 'all') {
    query += ' WHERE o.status = ?';
    params.push(status);
  }

  query += ' GROUP BY o.id ORDER BY o.created_at DESC';

  db.all(query, params, (err, rows) => {
    if (err) {
      console.error('Error fetching orders:', err);
      return res.status(500).json({ error: 'Failed to fetch orders' });
    }

    // Also fetch items for each order
    const ordersWithItems = rows.map(order => {
      return new Promise((resolve) => {
        db.all(
          'SELECT * FROM order_items WHERE order_id = ?',
          [order.order_id],
          (err, items) => {
            if (err) {
              resolve({ ...order, items: [] });
            } else {
              resolve({ ...order, items });
            }
          }
        );
      });
    });

    Promise.all(ordersWithItems).then(orders => {
      res.json(orders);
    });
  });
});

// Get order by ID
router.get('/:id', (req, res) => {
  const db = getDatabase();
  const { id } = req.params;

  db.get('SELECT * FROM orders WHERE order_id = ?', [id], (err, order) => {
    if (err) {
      console.error('Error fetching order:', err);
      return res.status(500).json({ error: 'Failed to fetch order' });
    }

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Get order items
    db.all('SELECT * FROM order_items WHERE order_id = ?', [id], (err, items) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to fetch order items' });
      }

      res.json({ ...order, items });
    });
  });
});

// Create new order
router.post('/', (req, res) => {
  const db = getDatabase();
  const {
    name,
    phone,
    email,
    delivery,
    street,
    house,
    apartment,
    comment,
    payment,
    items,
    total
  } = req.body;

  if (!name || !phone || !delivery || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const orderId = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  db.serialize(() => {
    db.run(
      `INSERT INTO orders (order_id, name, phone, email, delivery, street, house, apartment, comment, payment, total, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [orderId, name, phone, email || null, delivery, street || null, house || null, apartment || null, comment || null, payment || 'card', total],
      function(err) {
        if (err) {
          console.error('Error creating order:', err);
          return res.status(500).json({ error: 'Failed to create order' });
        }

        // Insert order items
        const stmt = db.prepare(`
          INSERT INTO order_items (order_id, product_name, price, quantity)
          VALUES (?, ?, ?, ?)
        `);

        items.forEach(item => {
          stmt.run(orderId, item.name, item.price, item.quantity);
        });

        stmt.finalize((err) => {
          if (err) {
            console.error('Error inserting order items:', err);
            return res.status(500).json({ error: 'Failed to create order items' });
          }

          res.status(201).json({
            message: 'Order created successfully',
            orderId,
            order: {
              id: orderId,
              name,
              phone,
              email,
              delivery,
              total,
              status: 'pending',
              items
            }
          });
        });
      }
    );
  });
});

// Update order status
router.put('/:id/status', (req, res) => {
  const db = getDatabase();
  const { id } = req.params;
  const { status } = req.body;

  const validStatuses = ['pending', 'preparing', 'delivering', 'completed', 'cancelled'];
  if (!status || !validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  db.run(
    'UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE order_id = ?',
    [status, id],
    function(err) {
      if (err) {
        console.error('Error updating order status:', err);
        return res.status(500).json({ error: 'Failed to update order status' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Order not found' });
      }

      res.json({ message: 'Order status updated', orderId: id, status });
    }
  );
});

// Get orders by phone (for user account)
router.get('/user/:phone', (req, res) => {
  const db = getDatabase();
  const { phone } = req.params;

  db.all('SELECT * FROM orders WHERE phone = ? ORDER BY created_at DESC', [phone], (err, orders) => {
    if (err) {
      console.error('Error fetching user orders:', err);
      return res.status(500).json({ error: 'Failed to fetch orders' });
    }

    // Get items for each order
    const ordersWithItems = orders.map(order => {
      return new Promise((resolve) => {
        db.all(
          'SELECT * FROM order_items WHERE order_id = ?',
          [order.order_id],
          (err, items) => {
            if (err) {
              resolve({ ...order, items: [] });
            } else {
              resolve({ ...order, items });
            }
          }
        );
      });
    });

    Promise.all(ordersWithItems).then(orders => {
      res.json(orders);
    });
  });
});

// UPDATE - Full update of order (except status, use /status endpoint for that)
router.put('/:id', (req, res) => {
  const db = getDatabase();
  const { id } = req.params;
  const {
    name,
    phone,
    email,
    delivery,
    street,
    house,
    apartment,
    comment,
    payment,
    items,
    total
  } = req.body;

  // Check if order exists
  db.get('SELECT * FROM orders WHERE order_id = ?', [id], (err, order) => {
    if (err) {
      console.error('Error checking order:', err);
      return res.status(500).json({ error: 'Failed to check order' });
    }

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const updates = [];
    const params = [];

    if (name !== undefined) {
      updates.push('name = ?');
      params.push(name);
    }
    if (phone !== undefined) {
      updates.push('phone = ?');
      params.push(phone);
    }
    if (email !== undefined) {
      updates.push('email = ?');
      params.push(email);
    }
    if (delivery !== undefined) {
      updates.push('delivery = ?');
      params.push(delivery);
    }
    if (street !== undefined) {
      updates.push('street = ?');
      params.push(street);
    }
    if (house !== undefined) {
      updates.push('house = ?');
      params.push(house);
    }
    if (apartment !== undefined) {
      updates.push('apartment = ?');
      params.push(apartment);
    }
    if (comment !== undefined) {
      updates.push('comment = ?');
      params.push(comment);
    }
    if (payment !== undefined) {
      updates.push('payment = ?');
      params.push(payment);
    }
    if (total !== undefined) {
      updates.push('total = ?');
      params.push(total);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id);

    db.serialize(() => {
      // Update order
      db.run(
        `UPDATE orders SET ${updates.join(', ')} WHERE order_id = ?`,
        params,
        function(err) {
          if (err) {
            console.error('Error updating order:', err);
            return res.status(500).json({ error: 'Failed to update order' });
          }

          // Update order items if provided
          if (items && Array.isArray(items)) {
            // Delete old items
            db.run('DELETE FROM order_items WHERE order_id = ?', [id], (err) => {
              if (err) {
                console.error('Error deleting old order items:', err);
              }

              // Insert new items
              const stmt = db.prepare(`
                INSERT INTO order_items (order_id, product_name, price, quantity)
                VALUES (?, ?, ?, ?)
              `);

              items.forEach(item => {
                stmt.run(id, item.name, item.price, item.quantity);
              });

              stmt.finalize((err) => {
                if (err) {
                  console.error('Error inserting new order items:', err);
                }

                // Return updated order
                db.get('SELECT * FROM orders WHERE order_id = ?', [id], (err, updatedOrder) => {
                  if (err) {
                    return res.json({ message: 'Order updated successfully' });
                  }

                  db.all('SELECT * FROM order_items WHERE order_id = ?', [id], (err, orderItems) => {
                    res.json({
                      message: 'Order updated successfully',
                      order: { ...updatedOrder, items: orderItems || items }
                    });
                  });
                });
              });
            });
          } else {
            // Return updated order without items update
            db.get('SELECT * FROM orders WHERE order_id = ?', [id], (err, updatedOrder) => {
              if (err) {
                return res.json({ message: 'Order updated successfully' });
              }

              db.all('SELECT * FROM order_items WHERE order_id = ?', [id], (err, orderItems) => {
                res.json({
                  message: 'Order updated successfully',
                  order: { ...updatedOrder, items: orderItems || [] }
                });
              });
            });
          }
        }
      );
    });
  });
});

// DELETE - Delete order
router.delete('/:id', (req, res) => {
  const db = getDatabase();
  const { id } = req.params;

  // Check if order exists
  db.get('SELECT * FROM orders WHERE order_id = ?', [id], (err, order) => {
    if (err) {
      console.error('Error checking order:', err);
      return res.status(500).json({ error: 'Failed to check order' });
    }

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    db.serialize(() => {
      // Delete order items first
      db.run('DELETE FROM order_items WHERE order_id = ?', [id], (err) => {
        if (err) {
          console.error('Error deleting order items:', err);
          return res.status(500).json({ error: 'Failed to delete order items' });
        }

        // Delete order
        db.run('DELETE FROM orders WHERE order_id = ?', [id], function(err) {
          if (err) {
            console.error('Error deleting order:', err);
            return res.status(500).json({ error: 'Failed to delete order' });
          }

          res.json({
            message: 'Order deleted successfully',
            deletedOrder: order
          });
        });
      });
    });
  });
});

module.exports = router;

