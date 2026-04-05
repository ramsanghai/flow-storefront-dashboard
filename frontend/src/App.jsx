import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import './App.css';

const API = process.env.REACT_APP_API_URL || '';

// ─── Helpers ──────────────────────────────────────────────────────────────
const fmt = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
const fmtK = (n) => n >= 1000 ? `₹${(n / 1000).toFixed(1)}k` : `₹${n}`;

const STATUS_META = {
  pending:    { color: '#f59e0b', bg: '#1f1a08', label: 'Pending' },
  processing: { color: '#3b82f6', bg: '#0d1a2a', label: 'Processing' },
  shipped:    { color: '#8b5cf6', bg: '#1a1030', label: 'Shipped' },
  delivered:  { color: '#10b981', bg: '#0a1f14', label: 'Delivered' },
  cancelled:  { color: '#ef4444', bg: '#1f0d0d', label: 'Cancelled' },
};

const PIE_COLORS = ['#6c5ce7', '#00cec9', '#fd79a8', '#fdcb6e', '#e17055'];

// ─── Main App ─────────────────────────────────────────────────────────────
export default function App() {
  const [view, setView] = useState('analytics');

  return (
    <div className="app">
      <Sidebar view={view} setView={setView} />
      <div className="content">
        {view === 'analytics' && <Analytics />}
        {view === 'products'  && <Products />}
        {view === 'orders'    && <Orders />}
      </div>
    </div>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────
function Sidebar({ view, setView }) {
  const nav = [
    { id: 'analytics', icon: '◈', label: 'Analytics' },
    { id: 'products',  icon: '⊞', label: 'Products' },
    { id: 'orders',    icon: '⊟', label: 'Orders' },
  ];
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-mark">F</div>
        <div><div className="logo-name">FLOW</div><div className="logo-sub">Storefront</div></div>
      </div>
      <nav className="sidebar-nav">
        {nav.map(n => (
          <button key={n.id} className={`nav-btn${view === n.id ? ' active' : ''}`} onClick={() => setView(n.id)}>
            <span className="nav-icon">{n.icon}</span>{n.label}
          </button>
        ))}
      </nav>
      <div className="sidebar-footer">D2C Dashboard v1.0</div>
    </aside>
  );
}

// ─── Analytics View ───────────────────────────────────────────────────────
function Analytics() {
  const [overview, setOverview]     = useState(null);
  const [revenueData, setRevData]   = useState([]);
  const [topProducts, setTopProds]  = useState([]);
  const [period, setPeriod]         = useState(30);
  const [loading, setLoading]       = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      axios.get(`${API}/api/analytics/overview`),
      axios.get(`${API}/api/analytics/revenue?days=${period}`),
      axios.get(`${API}/api/analytics/top-products`),
    ]).then(([ov, rev, tp]) => {
      setOverview(ov.data);
      setRevData(rev.data.data);
      setTopProds(tp.data.products);
    }).finally(() => setLoading(false));
  }, [period]);

  if (loading) return <div className="loading">Loading analytics…</div>;
  if (!overview) return null;

  const { totalRevenue, totalOrders, activeProducts, avgOrderValue } = overview.overview;
  const statusData = overview.statusBreakdown;

  return (
    <div className="view-content">
      <div className="view-header">
        <div>
          <h1>Analytics</h1>
          <p className="view-sub">Revenue insights & performance overview</p>
        </div>
        <div className="period-switcher">
          {[7, 30, 90].map(d => (
            <button key={d} className={`period-btn${period === d ? ' active' : ''}`} onClick={() => setPeriod(d)}>
              {d}d
            </button>
          ))}
        </div>
      </div>

      <div className="metric-grid">
        <MetricCard label="Total Revenue" value={fmt(totalRevenue)} sub="All time" accent="#00cec9" />
        <MetricCard label="Total Orders" value={totalOrders} sub="All time" accent="#6c5ce7" />
        <MetricCard label="Avg Order Value" value={fmt(avgOrderValue)} sub="Excl. cancelled" accent="#fd79a8" />
        <MetricCard label="Active Products" value={activeProducts} sub="In catalog" accent="#fdcb6e" />
      </div>

      <div className="chart-row">
        <div className="chart-card wide">
          <div className="chart-title">Revenue Trend — last {period} days</div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={revenueData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6c5ce7" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6c5ce7" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3a" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#8888aa' }} tickFormatter={v => v.slice(5)} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 11, fill: '#8888aa' }} tickFormatter={fmtK} width={56} />
              <Tooltip
                contentStyle={{ background: '#16161f', border: '1px solid #2a2a3a', borderRadius: 8, fontSize: 12 }}
                formatter={(v) => [fmt(v), 'Revenue']}
                labelFormatter={(l) => `Date: ${l}`}
              />
              <Area type="monotone" dataKey="revenue" stroke="#6c5ce7" strokeWidth={2} fill="url(#revGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <div className="chart-title">Order Status</div>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={statusData} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={80} paddingAngle={3}>
                {statusData.map((entry, i) => (
                  <Cell key={i} fill={STATUS_META[entry.status]?.color || '#888'} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: '#16161f', border: '1px solid #2a2a3a', borderRadius: 8, fontSize: 12 }} />
              <Legend formatter={v => <span style={{ fontSize: 12, color: '#8888aa', textTransform: 'capitalize' }}>{v}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="chart-row">
        <div className="chart-card wide">
          <div className="chart-title">Top Products by Revenue</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={topProducts} layout="vertical" margin={{ left: 10, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3a" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#8888aa' }} tickFormatter={fmtK} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#8888aa' }} width={140} />
              <Tooltip contentStyle={{ background: '#16161f', border: '1px solid #2a2a3a', borderRadius: 8, fontSize: 12 }} formatter={v => [fmt(v), 'Revenue']} />
              <Bar dataKey="revenue" fill="#00cec9" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <div className="chart-title">Revenue by Category</div>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={overview.categoryRevenue} dataKey="revenue" nameKey="category" cx="50%" cy="50%" outerRadius={80} paddingAngle={3}>
                {overview.categoryRevenue.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: '#16161f', border: '1px solid #2a2a3a', borderRadius: 8, fontSize: 12 }} formatter={v => [fmt(v), 'Revenue']} />
              <Legend formatter={v => <span style={{ fontSize: 11, color: '#8888aa' }}>{v}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value, sub, accent }) {
  return (
    <div className="metric-card">
      <div className="metric-label">{label}</div>
      <div className="metric-value" style={{ color: accent }}>{value}</div>
      <div className="metric-sub">{sub}</div>
    </div>
  );
}

// ─── Products View ────────────────────────────────────────────────────────
function Products() {
  const [products, setProducts] = useState([]);
  const [search, setSearch]     = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading]   = useState(true);
  const [modal, setModal]       = useState(null); // null | 'add' | product obj

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    const params = {};
    if (search) params.search = search;
    if (category) params.category = category;
    const { data } = await axios.get(`${API}/api/products`, { params });
    setProducts(data.products);
    setLoading(false);
  }, [search, category]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    await axios.delete(`${API}/api/products/${id}`);
    fetchProducts();
  };

  const handleToggleActive = async (p) => {
    await axios.put(`${API}/api/products/${p.id}`, { active: !p.active });
    fetchProducts();
  };

  const categories = [...new Set(products.map(p => p.category))];

  return (
    <div className="view-content">
      <div className="view-header">
        <div>
          <h1>Products</h1>
          <p className="view-sub">{products.length} items in catalog</p>
        </div>
        <button className="btn-primary" onClick={() => setModal('add')}>+ Add Product</button>
      </div>

      <div className="table-controls">
        <input type="text" placeholder="Search products…" value={search} onChange={e => setSearch(e.target.value)} className="table-search" />
        <select className="table-select" value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {loading ? <div className="loading">Loading…</div> : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Product</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {products.map(p => (
                <tr key={p.id}>
                  <td><div className="product-name">{p.name}</div></td>
                  <td><code className="sku">{p.sku}</code></td>
                  <td><span className="cat-badge">{p.category}</span></td>
                  <td className="num">{fmt(p.price)}</td>
                  <td className="num">{p.stock}</td>
                  <td>
                    <span className={`status-badge ${p.active ? 'active' : 'inactive'}`}>
                      {p.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div className="action-row">
                      <button className="action-btn" onClick={() => setModal(p)}>Edit</button>
                      <button className="action-btn warn" onClick={() => handleToggleActive(p)}>
                        {p.active ? 'Deactivate' : 'Activate'}
                      </button>
                      <button className="action-btn danger" onClick={() => handleDelete(p.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <ProductModal
          product={modal === 'add' ? null : modal}
          onClose={() => setModal(null)}
          onSave={() => { setModal(null); fetchProducts(); }}
        />
      )}
    </div>
  );
}

function ProductModal({ product, onClose, onSave }) {
  const [form, setForm] = useState({
    name: product?.name || '',
    sku: product?.sku || '',
    category: product?.category || '',
    price: product?.price || '',
    stock: product?.stock || 0,
    description: product?.description || '',
  });
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (product) {
        await axios.put(`${API}/api/products/${product.id}`, form);
      } else {
        await axios.post(`${API}/api/products`, form);
      }
      onSave();
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving product');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2>{product ? 'Edit Product' : 'Add Product'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-group"><label>Product Name</label><input value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Ceramic Mug" /></div>
          <div className="form-row">
            <div className="form-group"><label>SKU</label><input value={form.sku} onChange={e => set('sku', e.target.value)} placeholder="MUG-001" disabled={!!product} /></div>
            <div className="form-group"><label>Category</label><input value={form.category} onChange={e => set('category', e.target.value)} placeholder="e.g. Drinkware" /></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label>Price (₹)</label><input type="number" value={form.price} onChange={e => set('price', e.target.value)} placeholder="499" /></div>
            <div className="form-group"><label>Stock</label><input type="number" value={form.stock} onChange={e => set('stock', e.target.value)} /></div>
          </div>
          <div className="form-group"><label>Description</label><textarea value={form.description} onChange={e => set('description', e.target.value)} rows={3} /></div>
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving…' : product ? 'Save Changes' : 'Add Product'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Orders View ──────────────────────────────────────────────────────────
function Orders() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    const params = { status: statusFilter };
    if (search) params.search = search;
    const { data } = await axios.get(`${API}/api/orders`, { params });
    setOrders(data.orders);
    setLoading(false);
  }, [statusFilter, search]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const handleStatusChange = async (id, status) => {
    await axios.patch(`${API}/api/orders/${id}/status`, { status });
    fetchOrders();
  };

  const statuses = ['all', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'];

  return (
    <div className="view-content">
      <div className="view-header">
        <div>
          <h1>Orders</h1>
          <p className="view-sub">{orders.length} orders</p>
        </div>
      </div>

      <div className="table-controls">
        <input type="text" placeholder="Search by name, email, ID…" value={search} onChange={e => setSearch(e.target.value)} className="table-search" />
        <div className="status-filters">
          {statuses.map(s => (
            <button key={s} className={`status-filter-btn${statusFilter === s ? ' active' : ''}`}
              style={statusFilter === s && s !== 'all' ? { borderColor: STATUS_META[s]?.color, color: STATUS_META[s]?.color } : {}}
              onClick={() => setStatusFilter(s)}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? <div className="loading">Loading…</div> : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Order ID</th><th>Customer</th><th>City</th><th>Total</th><th>Items</th><th>Status</th><th>Date</th><th>Update Status</th></tr>
            </thead>
            <tbody>
              {orders.map(o => {
                const sm = STATUS_META[o.status] || {};
                return (
                  <tr key={o.id} className="clickable-row" onClick={() => setSelected(o)}>
                    <td><code className="sku">{o.id.slice(0, 8)}…</code></td>
                    <td>
                      <div className="product-name">{o.customer_name}</div>
                      <div className="product-sub">{o.customer_email}</div>
                    </td>
                    <td>{o.city}</td>
                    <td className="num">{fmt(o.total)}</td>
                    <td className="num">{o.items_count}</td>
                    <td onClick={e => e.stopPropagation()}>
                      <span className="status-pill" style={{ background: sm.bg, color: sm.color }}>{sm.label || o.status}</span>
                    </td>
                    <td>{new Date(o.created_at).toLocaleDateString('en-IN')}</td>
                    <td onClick={e => e.stopPropagation()}>
                      <select className="status-select" value={o.status}
                        onChange={e => handleStatusChange(o.id, e.target.value)}>
                        {['pending', 'processing', 'shipped', 'delivered', 'cancelled'].map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {selected && <OrderDetailModal order={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function OrderDetailModal({ order, onClose }) {
  const [detail, setDetail] = useState(null);
  useEffect(() => {
    axios.get(`${API}/api/orders/${order.id}`).then(r => setDetail(r.data.order));
  }, [order.id]);
  const sm = STATUS_META[order.status] || {};

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2>Order Details</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="detail-row"><span>Order ID</span><code>{order.id}</code></div>
          <div className="detail-row"><span>Customer</span><strong>{order.customer_name}</strong></div>
          <div className="detail-row"><span>Email</span>{order.customer_email}</div>
          <div className="detail-row"><span>City</span>{order.city || '—'}</div>
          <div className="detail-row"><span>Status</span><span className="status-pill" style={{ background: sm.bg, color: sm.color }}>{sm.label}</span></div>
          <div className="detail-row"><span>Total</span><strong>{fmt(order.total)}</strong></div>
          <div className="detail-row"><span>Date</span>{new Date(order.created_at).toLocaleString('en-IN')}</div>
          {detail?.items?.length > 0 && (
            <div className="order-items">
              <div className="detail-label">Items</div>
              {detail.items.map(i => (
                <div key={i.id} className="order-item-row">
                  <span>{i.product_name}</span>
                  <span>× {i.quantity}</span>
                  <span>{fmt(i.unit_price)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn-primary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
