require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const db = require('./db');
const fs = require('fs');
const path = require('path');

// Ensure data dir exists
fs.mkdirSync(path.join(__dirname, '../../data'), { recursive: true });

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

// ════════════════════════════════════════════════
//  PRODUCTS — Full CRUD
// ════════════════════════════════════════════════

// GET /api/products
app.get('/api/products', (req, res) => {
  const { category, search, active } = req.query;
  let query = 'SELECT * FROM products WHERE 1=1';
  const params = [];

  if (active !== undefined) { query += ' AND active = ?'; params.push(active === 'true' ? 1 : 0); }
  if (category) { query += ' AND category = ?'; params.push(category); }
  if (search) {
    query += ' AND (name LIKE ? OR sku LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  query += ' ORDER BY created_at DESC';

  const products = db.prepare(query).all(...params);
  res.json({ success: true, total: products.length, products });
});

// GET /api/products/:id
app.get('/api/products/:id', (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  res.json({ success: true, product });
});

// POST /api/products
app.post('/api/products', (req, res) => {
  const { name, sku, category, price, stock, description, image_url } = req.body;
  if (!name || !sku || !category || !price) {
    return res.status(400).json({ success: false, message: 'name, sku, category, price are required' });
  }
  try {
    const id = uuidv4();
    db.prepare(
      `INSERT INTO products (id, name, sku, category, price, stock, description, image_url, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
    ).run(id, name, sku, category, Number(price), Number(stock || 0), description || '', image_url || '');
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    res.status(201).json({ success: true, product });
  } catch (err) {
    if (err.message.includes('UNIQUE')) return res.status(409).json({ success: false, message: 'SKU already exists' });
    throw err;
  }
});

// PUT /api/products/:id
app.put('/api/products/:id', (req, res) => {
  const { name, category, price, stock, description, image_url, active } = req.body;
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ success: false, message: 'Product not found' });

  db.prepare(
    `UPDATE products SET name=?, category=?, price=?, stock=?, description=?, image_url=?, active=?, updated_at=datetime('now') WHERE id=?`
  ).run(
    name ?? existing.name,
    category ?? existing.category,
    price !== undefined ? Number(price) : existing.price,
    stock !== undefined ? Number(stock) : existing.stock,
    description ?? existing.description,
    image_url ?? existing.image_url,
    active !== undefined ? (active ? 1 : 0) : existing.active,
    req.params.id
  );
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  res.json({ success: true, product });
});

// DELETE /api/products/:id
app.delete('/api/products/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ success: false, message: 'Product not found' });
  db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: 'Product deleted' });
});

// ════════════════════════════════════════════════
//  ORDERS
// ════════════════════════════════════════════════

// GET /api/orders
app.get('/api/orders', (req, res) => {
  const { status, search, limit = 50, offset = 0 } = req.query;
  let query = 'SELECT * FROM orders WHERE 1=1';
  const params = [];

  if (status && status !== 'all') { query += ' AND status = ?'; params.push(status); }
  if (search) {
    query += ' AND (customer_name LIKE ? OR customer_email LIKE ? OR id LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(Number(limit), Number(offset));

  const orders = db.prepare(query).all(...params);
  const total = db.prepare('SELECT COUNT(*) as c FROM orders WHERE 1=1' +
    (status && status !== 'all' ? ' AND status = ?' : '')).get(...(status && status !== 'all' ? [status] : []));

  res.json({ success: true, total: total.c, orders });
});

// GET /api/orders/:id
app.get('/api/orders/:id', (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(req.params.id);
  res.json({ success: true, order: { ...order, items } });
});

// PATCH /api/orders/:id/status
app.patch('/api/orders/:id/status', (req, res) => {
  const { status } = req.body;
  const valid = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
  if (!valid.includes(status)) {
    return res.status(400).json({ success: false, message: `Status must be one of: ${valid.join(', ')}` });
  }
  const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ success: false, message: 'Order not found' });

  db.prepare(`UPDATE orders SET status=?, updated_at=datetime('now') WHERE id=?`).run(status, req.params.id);
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  res.json({ success: true, order });
});

// ════════════════════════════════════════════════
//  ANALYTICS
// ════════════════════════════════════════════════

// GET /api/analytics/overview
app.get('/api/analytics/overview', (req, res) => {
  const totalRevenue = db.prepare(
    "SELECT COALESCE(SUM(total),0) as r FROM orders WHERE status != 'cancelled'"
  ).get().r;

  const totalOrders = db.prepare('SELECT COUNT(*) as c FROM orders').get().c;
  const activeProducts = db.prepare('SELECT COUNT(*) as c FROM products WHERE active = 1').get().c;

  const avgOrderValue = db.prepare(
    "SELECT COALESCE(AVG(total),0) as a FROM orders WHERE status != 'cancelled'"
  ).get().a;

  const statusBreakdown = db.prepare(
    'SELECT status, COUNT(*) as count FROM orders GROUP BY status'
  ).all();

  const categoryRevenue = db.prepare(`
    SELECT p.category, COALESCE(SUM(oi.unit_price * oi.quantity),0) as revenue, COUNT(DISTINCT o.id) as orders
    FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    JOIN orders o ON o.id = oi.order_id
    WHERE o.status != 'cancelled'
    GROUP BY p.category
    ORDER BY revenue DESC
  `).all();

  res.json({
    success: true,
    overview: {
      totalRevenue: Math.round(totalRevenue),
      totalOrders,
      activeProducts,
      avgOrderValue: Math.round(avgOrderValue),
    },
    statusBreakdown,
    categoryRevenue,
  });
});

// GET /api/analytics/revenue — daily revenue for last 90 days
app.get('/api/analytics/revenue', (req, res) => {
  const days = Number(req.query.days) || 90;
  const rows = db.prepare(`
    SELECT
      date(created_at) as date,
      COALESCE(SUM(total),0) as revenue,
      COUNT(*) as orders
    FROM orders
    WHERE created_at >= date('now', '-${days} days')
      AND status != 'cancelled'
    GROUP BY date(created_at)
    ORDER BY date ASC
  `).all();

  // Fill gaps with zero
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const found = rows.find(r => r.date === dateStr);
    result.push({ date: dateStr, revenue: found ? Math.round(found.revenue) : 0, orders: found ? found.orders : 0 });
  }

  res.json({ success: true, data: result });
});

// GET /api/analytics/top-products
app.get('/api/analytics/top-products', (req, res) => {
  const top = db.prepare(`
    SELECT p.id, p.name, p.category, p.price,
      SUM(oi.quantity) as units_sold,
      SUM(oi.unit_price * oi.quantity) as revenue
    FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    JOIN orders o ON o.id = oi.order_id
    WHERE o.status != 'cancelled'
    GROUP BY p.id
    ORDER BY revenue DESC
    LIMIT 5
  `).all();
  res.json({ success: true, products: top });
});

// GET /api/health
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`[FLOW] Server running on http://localhost:${PORT}`);
});
