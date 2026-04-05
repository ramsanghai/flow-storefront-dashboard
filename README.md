# FLOW — Smart Storefront Dashboard

A full-stack D2C brand dashboard with product catalog management, order tracking, and revenue analytics.

## Features

### Products (Full CRUD)
- Add, edit, delete, activate/deactivate products
- Filter by category, search by name or SKU
- Stock tracking per product

### Orders
- Real-time order listing with status filters
- Update order status (Pending → Processing → Shipped → Delivered / Cancelled)
- Click any order to view full details including line items
- Search by customer name, email, or order ID

### Analytics
- Revenue trend chart (7 / 30 / 90 day toggle) — Recharts AreaChart
- Order status breakdown — PieChart
- Top 5 products by revenue — horizontal BarChart
- Revenue by category — PieChart
- Key metrics: Total Revenue, Total Orders, Avg Order Value, Active Products

## Tech Stack

| Layer     | Tech                             |
|-----------|----------------------------------|
| Frontend  | React 18, Recharts, Axios        |
| Backend   | Node.js, Express                 |
| Database  | SQLite (better-sqlite3)          |
| Deploy    | Vercel (frontend) + Render (backend) |

## Setup

### Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev   # runs on http://localhost:5001
```

The SQLite database is auto-created at `data/flow.db` on first run, seeded with 10 products and 60 sample orders.

### Frontend
```bash
cd frontend
npm install
npm start     # runs on http://localhost:3000
```

## API Reference

### Products
| Method | Endpoint            | Description              |
|--------|---------------------|--------------------------|
| GET    | /api/products       | List products (filterable)|
| GET    | /api/products/:id   | Get single product       |
| POST   | /api/products       | Create product           |
| PUT    | /api/products/:id   | Update product           |
| DELETE | /api/products/:id   | Delete product           |

### Orders
| Method | Endpoint                   | Description              |
|--------|----------------------------|--------------------------|
| GET    | /api/orders                | List orders (filterable) |
| GET    | /api/orders/:id            | Get order with items     |
| PATCH  | /api/orders/:id/status     | Update order status      |

### Analytics
| Method | Endpoint                        | Description              |
|--------|---------------------------------|--------------------------|
| GET    | /api/analytics/overview         | KPIs + status + category |
| GET    | /api/analytics/revenue?days=30  | Daily revenue trend      |
| GET    | /api/analytics/top-products     | Top 5 by revenue         |

### Product Request Body (POST/PUT)
```json
{
  "name": "Ceramic Mug",
  "sku": "MUG-001",
  "category": "Drinkware",
  "price": 899,
  "stock": 100,
  "description": "Handcrafted ceramic mug"
}
```

## Deployment

### Frontend → Vercel
```bash
cd frontend
npm run build
# Push to GitHub → Import in vercel.com
# Set REACT_APP_API_URL=https://your-render-url.onrender.com
```

### Backend → Render
- Create Web Service → connect repo
- Root directory: `backend`
- Build command: `npm install`
- Start command: `node src/index.js`
- Add env var: `PORT=5001`

> **Note**: For production, replace SQLite with PostgreSQL (use `pg` or `prisma`). SQLite works perfectly for this demo and evaluation.

---
Built by Ram Sanghai for KraftX Works CLAUDEpreneur evaluation.
