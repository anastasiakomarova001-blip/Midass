const express = require('express');
const router = express.Router();
const { getDatabase } = require('../database/database');

// Get dashboard statistics
router.get('/dashboard', (req, res) => {
  const db = getDatabase();

  const stats = {};

  // Total orders
  db.get('SELECT COUNT(*) as count FROM orders', [], (err, row) => {
    if (err) {
      console.error('Error fetching total orders:', err);
      return res.status(500).json({ error: 'Failed to fetch statistics' });
    }
    stats.totalOrders = row.count;

    // Total revenue
    db.get('SELECT COALESCE(SUM(total), 0) as revenue FROM orders', [], (err, row) => {
      if (err) {
        console.error('Error fetching revenue:', err);
        return res.status(500).json({ error: 'Failed to fetch statistics' });
      }
      stats.totalRevenue = row.revenue;

      // Unique customers
      db.get('SELECT COUNT(DISTINCT phone) as count FROM orders', [], (err, row) => {
        if (err) {
          console.error('Error fetching unique customers:', err);
          return res.status(500).json({ error: 'Failed to fetch statistics' });
        }
        stats.uniqueCustomers = row.count;

        // Active promotions
        db.get('SELECT COUNT(*) as count FROM promotions WHERE status = ?', ['active'], (err, row) => {
          if (err) {
            console.error('Error fetching active promotions:', err);
            return res.status(500).json({ error: 'Failed to fetch statistics' });
          }
          stats.activePromotions = row.count;

          // Recent orders (last 5)
          db.all(
            `SELECT o.*, 
                    GROUP_CONCAT(oi.product_name || ' x' || oi.quantity) as items_summary
             FROM orders o
             LEFT JOIN order_items oi ON o.order_id = oi.order_id
             GROUP BY o.id
             ORDER BY o.created_at DESC
             LIMIT 5`,
            [],
            (err, orders) => {
              if (err) {
                console.error('Error fetching recent orders:', err);
                stats.recentOrders = [];
              } else {
                stats.recentOrders = orders;
              }

              res.json(stats);
            }
          );
        });
      });
    });
  });
});

// Get orders by status statistics
router.get('/orders/by-status', (req, res) => {
  const db = getDatabase();

  db.all(
    `SELECT status, COUNT(*) as count, COALESCE(SUM(total), 0) as revenue
     FROM orders
     GROUP BY status
     ORDER BY count DESC`,
    [],
    (err, rows) => {
      if (err) {
        console.error('Error fetching orders by status:', err);
        return res.status(500).json({ error: 'Failed to fetch statistics' });
      }
      res.json(rows);
    }
  );
});

// Get revenue by date range
router.get('/revenue', (req, res) => {
  const db = getDatabase();
  const { startDate, endDate } = req.query;

  let query = 'SELECT COALESCE(SUM(total), 0) as revenue, COUNT(*) as orders FROM orders WHERE 1=1';
  const params = [];

  if (startDate) {
    query += ' AND DATE(created_at) >= ?';
    params.push(startDate);
  }

  if (endDate) {
    query += ' AND DATE(created_at) <= ?';
    params.push(endDate);
  }

  db.get(query, params, (err, row) => {
    if (err) {
      console.error('Error fetching revenue:', err);
      return res.status(500).json({ error: 'Failed to fetch revenue' });
    }
    res.json(row);
  });
});

// Get daily revenue for chart
router.get('/revenue/daily', (req, res) => {
  const db = getDatabase();
  const { days = 30 } = req.query;

  db.all(
    `SELECT 
       DATE(created_at) as date,
       COUNT(*) as orders,
       COALESCE(SUM(total), 0) as revenue
     FROM orders
     WHERE DATE(created_at) >= DATE('now', '-' || ? || ' days')
     GROUP BY DATE(created_at)
     ORDER BY date DESC`,
    [days],
    (err, rows) => {
      if (err) {
        console.error('Error fetching daily revenue:', err);
        return res.status(500).json({ error: 'Failed to fetch daily revenue' });
      }
      res.json(rows);
    }
  );
});

// Get popular products
router.get('/products/popular', (req, res) => {
  const db = getDatabase();
  const { limit = 10 } = req.query;

  db.all(
    `SELECT 
       oi.product_name as name,
       SUM(oi.quantity) as total_quantity,
       COUNT(DISTINCT oi.order_id) as order_count,
       SUM(oi.price * oi.quantity) as total_revenue
     FROM order_items oi
     GROUP BY oi.product_name
     ORDER BY total_quantity DESC
     LIMIT ?`,
    [limit],
    (err, rows) => {
      if (err) {
        console.error('Error fetching popular products:', err);
        return res.status(500).json({ error: 'Failed to fetch popular products' });
      }
      res.json(rows);
    }
  );
});

// Get products by category statistics
router.get('/products/by-category', (req, res) => {
  const db = getDatabase();

  db.all(
    `SELECT 
       p.category,
       COUNT(*) as product_count,
       COALESCE(SUM(oi.quantity), 0) as total_sold,
       COALESCE(SUM(oi.price * oi.quantity), 0) as revenue
     FROM products p
     LEFT JOIN order_items oi ON p.name = oi.product_name
     WHERE p.category IS NOT NULL
     GROUP BY p.category
     ORDER BY revenue DESC`,
    [],
    (err, rows) => {
      if (err) {
        console.error('Error fetching products by category:', err);
        return res.status(500).json({ error: 'Failed to fetch statistics' });
      }
      res.json(rows);
    }
  );
});

// Get customer statistics
router.get('/customers', (req, res) => {
  const db = getDatabase();

  db.all(
    `SELECT 
       phone,
       name,
       COUNT(*) as order_count,
       COALESCE(SUM(total), 0) as total_spent,
       MAX(created_at) as last_order_date
     FROM orders
     GROUP BY phone, name
     ORDER BY total_spent DESC`,
    [],
    (err, rows) => {
      if (err) {
        console.error('Error fetching customer statistics:', err);
        return res.status(500).json({ error: 'Failed to fetch customer statistics' });
      }
      res.json(rows);
    }
  );
});

// Get top customers
router.get('/customers/top', (req, res) => {
  const db = getDatabase();
  const { limit = 10 } = req.query;

  db.all(
    `SELECT 
       phone,
       name,
       COUNT(*) as order_count,
       COALESCE(SUM(total), 0) as total_spent,
       MAX(created_at) as last_order_date
     FROM orders
     GROUP BY phone, name
     ORDER BY total_spent DESC
     LIMIT ?`,
    [limit],
    (err, rows) => {
      if (err) {
        console.error('Error fetching top customers:', err);
        return res.status(500).json({ error: 'Failed to fetch top customers' });
      }
      res.json(rows);
    }
  );
});

module.exports = router;







