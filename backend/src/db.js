const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const DB_DIR = path.join(__dirname, '../../data');
const DB_PATH = path.join(DB_DIR, 'flow.db');

// Auto-create data directory if it doesn't exist
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent performance
db.pragma('journal_mode = WAL');

// ── Schema ────────────────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    sku TEXT UNIQUE NOT NULL,
    category TEXT NOT NULL,
    price REAL NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0,
    image_url TEXT,
    description TEXT,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    total REAL NOT NULL,
    items_count INTEGER NOT NULL,
    address TEXT,
    city TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    product_name TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price REAL NOT NULL,
    FOREIGN KEY(order_id) REFERENCES orders(id),
    FOREIGN KEY(product_id) REFERENCES products(id)
  );
`);

// ── Seed Data ─────────────────────────────────────────────────────────────
function seed() {
  const count = db.prepare('SELECT COUNT(*) as c FROM products').get();
  if (count.c > 0) return;

  const products = [
    { id: uuidv4(), name: 'Ceramic Mug — Slate', sku: 'MUG-SL-001', category: 'Drinkware', price: 899, stock: 120 },
    { id: uuidv4(), name: 'Linen Tote Bag', sku: 'BAG-LI-002', category: 'Accessories', price: 1299, stock: 85 },
    { id: uuidv4(), name: 'Bamboo Notebook A5', sku: 'NOTE-BM-003', category: 'Stationery', price: 499, stock: 200 },
    { id: uuidv4(), name: 'Beeswax Candle — Pine', sku: 'CND-BW-004', category: 'Home', price: 649, stock: 60 },
    { id: uuidv4(), name: 'Cotton Pouch Set', sku: 'PCH-CT-005', category: 'Accessories', price: 349, stock: 150 },
    { id: uuidv4(), name: 'Handmade Soap Bar', sku: 'SOP-HM-006', category: 'Wellness', price: 249, stock: 300 },
    { id: uuidv4(), name: 'Walnut Coaster Set', sku: 'CST-WN-007', category: 'Home', price: 799, stock: 45 },
    { id: uuidv4(), name: 'Recycled Glass Bottle', sku: 'BTL-RG-008', category: 'Drinkware', price: 1099, stock: 70 },
    { id: uuidv4(), name: 'Terracotta Planter', sku: 'PLT-TC-009', category: 'Home', price: 599, stock: 40 },
    { id: uuidv4(), name: 'Hemp Desk Mat', sku: 'DKM-HP-010', category: 'Stationery', price: 1499, stock: 30 },
  ];

  const insertProduct = db.prepare(
    `INSERT INTO products (id, name, sku, category, price, stock, description, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now', ?), datetime('now'))`
  );

  products.forEach((p, i) => {
    const daysAgo = `-${Math.floor(Math.random() * 90)} days`;
    insertProduct.run(p.id, p.name, p.sku, p.category, p.price, p.stock,
      `Sustainably made ${p.name.toLowerCase()} crafted for everyday use.`, daysAgo);
  });

  const statuses = ['delivered', 'delivered', 'delivered', 'shipped', 'processing', 'pending', 'cancelled'];
  const cities = ['Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai', 'Pune', 'Kolkata', 'Ahmedabad'];
  const names = ['Priya Sharma', 'Arjun Mehta', 'Sneha Iyer', 'Rahul Gupta', 'Anjali Verma',
    'Vikram Singh', 'Nisha Patel', 'Karan Joshi', 'Meera Nair', 'Aditya Kumar',
    'Divya Reddy', 'Saurabh Yadav', 'Pooja Mishra', 'Rohit Agarwal', 'Kavita Desai'];

  const insertOrder = db.prepare(
    `INSERT INTO orders (id, customer_name, customer_email, status, total, items_count, city, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now', ?), datetime('now', ?))`
  );
  const insertOrderItem = db.prepare(
    `INSERT INTO order_items (id, order_id, product_id, product_name, quantity, unit_price)
     VALUES (?, ?, ?, ?, ?, ?)`
  );

  for (let i = 0; i < 60; i++) {
    const id = uuidv4();
    const name = names[Math.floor(Math.random() * names.length)];
    const email = name.toLowerCase().replace(' ', '.') + '@example.com';
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const city = cities[Math.floor(Math.random() * cities.length)];
    const daysAgo = `-${Math.floor(Math.random() * 90)} days`;
    const itemCount = Math.floor(Math.random() * 3) + 1;
    const selectedProducts = products.sort(() => Math.random() - 0.5).slice(0, itemCount);
    const total = selectedProducts.reduce((s, p) => s + p.price, 0);

    insertOrder.run(id, name, email, status, total, itemCount, city, daysAgo, daysAgo);
    selectedProducts.forEach(p => {
      insertOrderItem.run(uuidv4(), id, p.id, p.name, 1, p.price);
    });
  }

  console.log('[FLOW] Database seeded successfully');
}

seed();

module.exports = db;
