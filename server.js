/**
 * ╔══════════════════════════════════════════════════╗
 * ║        GOURMET RESTAURANT — REST API             ║
 * ║   Express + JSON File Database                   ║
 * ╚══════════════════════════════════════════════════╝
 *
 * Endpoints:
 *
 *  SITE DATA
 *  GET    /api/site          → get all site data
 *  PUT    /api/site          → update full site data
 *
 *  HERO
 *  GET    /api/hero          → get hero section
 *  PUT    /api/hero          → update hero section
 *
 *  BRANDING
 *  GET    /api/branding      → get branding
 *  PUT    /api/branding      → update branding
 *
 *  CATEGORIES
 *  GET    /api/categories    → list all categories
 *  POST   /api/categories    → add category
 *  PUT    /api/categories/:id → update category
 *  DELETE /api/categories/:id → delete category
 *
 *  FEATURES
 *  GET    /api/features      → list features
 *  PUT    /api/features      → replace all features
 *
 *  MENU
 *  GET    /api/menu          → all menu items (all cats)
 *  GET    /api/menu/:cat     → items in category
 *  POST   /api/menu/:cat     → add item to category
 *  PUT    /api/menu/:cat/:id → update item
 *  DELETE /api/menu/:cat/:id → delete item
 *
 *  FOOTER
 *  GET    /api/footer        → get footer data
 *  PUT    /api/footer        → update footer data
 *
 *  ORDERS
 *  GET    /api/orders        → list orders
 *  POST   /api/orders        → create order
 *  PUT    /api/orders/:id    → update order status
 *  DELETE /api/orders/:id    → delete order
 */

const express = require('express');
const cors    = require('cors');
const fs      = require('fs');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 3000;
const DB   = path.join(__dirname, 'data.json');

/* ─── Middleware ─── */
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname)); // serve index.html & admin.html

/* ─── DB helpers ─── */
function readDB() {
  return JSON.parse(fs.readFileSync(DB, 'utf-8'));
}

function writeDB(data) {
  fs.writeFileSync(DB, JSON.stringify(data, null, 2), 'utf-8');
}

/* ─── Logger ─── */
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

/* ════════════════════════════════════════
   SITE — full snapshot
════════════════════════════════════════ */
app.get('/api/site', (req, res) => {
  const db = readDB();
  const { orders, nextItemId, ...site } = db; // exclude internal fields
  res.json({ success: true, data: site });
});

app.put('/api/site', (req, res) => {
  const db = readDB();
  const allowed = ['hero','branding','categories','features','menu','footer'];
  allowed.forEach(k => { if (req.body[k] !== undefined) db[k] = req.body[k]; });
  writeDB(db);
  res.json({ success: true, message: 'Site updated', data: req.body });
});

/* ════════════════════════════════════════
   HERO
════════════════════════════════════════ */
app.get('/api/hero', (req, res) => {
  res.json({ success: true, data: readDB().hero });
});

app.put('/api/hero', (req, res) => {
  const db = readDB();
  db.hero = { ...db.hero, ...req.body };
  writeDB(db);
  res.json({ success: true, data: db.hero });
});

/* ════════════════════════════════════════
   BRANDING
════════════════════════════════════════ */
app.get('/api/branding', (req, res) => {
  res.json({ success: true, data: readDB().branding });
});

app.put('/api/branding', (req, res) => {
  const db = readDB();
  db.branding = { ...db.branding, ...req.body };
  writeDB(db);
  res.json({ success: true, data: db.branding });
});

/* ════════════════════════════════════════
   CATEGORIES
════════════════════════════════════════ */
app.get('/api/categories', (req, res) => {
  res.json({ success: true, data: readDB().categories });
});

app.post('/api/categories', (req, res) => {
  const { id, title, desc, img } = req.body;
  if (!id || !title) return res.status(400).json({ success: false, message: 'id and title are required' });

  const db = readDB();
  if (db.categories.find(c => c.id === id))
    return res.status(409).json({ success: false, message: 'Category already exists' });

  const cat = { id, title, desc: desc || '', img: img || '' };
  db.categories.push(cat);
  if (!db.menu[id]) db.menu[id] = [];
  writeDB(db);
  res.status(201).json({ success: true, data: cat });
});

app.put('/api/categories/:id', (req, res) => {
  const db = readDB();
  const idx = db.categories.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Category not found' });

  db.categories[idx] = { ...db.categories[idx], ...req.body };
  writeDB(db);
  res.json({ success: true, data: db.categories[idx] });
});

app.delete('/api/categories/:id', (req, res) => {
  const db = readDB();
  const idx = db.categories.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Category not found' });

  db.categories.splice(idx, 1);
  delete db.menu[req.params.id];
  writeDB(db);
  res.json({ success: true, message: `Category '${req.params.id}' deleted` });
});

/* ════════════════════════════════════════
   FEATURES
════════════════════════════════════════ */
app.get('/api/features', (req, res) => {
  res.json({ success: true, data: readDB().features });
});

app.put('/api/features', (req, res) => {
  if (!Array.isArray(req.body))
    return res.status(400).json({ success: false, message: 'Body must be an array' });
  const db = readDB();
  db.features = req.body;
  writeDB(db);
  res.json({ success: true, data: db.features });
});

/* ════════════════════════════════════════
   MENU
════════════════════════════════════════ */
app.get('/api/menu', (req, res) => {
  res.json({ success: true, data: readDB().menu });
});

app.get('/api/menu/:cat', (req, res) => {
  const db = readDB();
  const items = db.menu[req.params.cat];
  if (!items) return res.status(404).json({ success: false, message: 'Category not found' });
  res.json({ success: true, data: items });
});

app.post('/api/menu/:cat', (req, res) => {
  const db = readDB();
  if (!db.menu[req.params.cat])
    return res.status(404).json({ success: false, message: 'Category not found' });

  const { name, desc, price, img } = req.body;
  if (!name || price === undefined)
    return res.status(400).json({ success: false, message: 'name and price are required' });

  const item = {
    id:     db.nextItemId++,
    name,
    desc:   desc || '',
    price:  parseFloat(price),
    img:    img || '',
    active: true
  };

  db.menu[req.params.cat].push(item);
  writeDB(db);
  res.status(201).json({ success: true, data: item });
});

app.put('/api/menu/:cat/:id', (req, res) => {
  const db = readDB();
  const items = db.menu[req.params.cat];
  if (!items) return res.status(404).json({ success: false, message: 'Category not found' });

  const idx = items.findIndex(i => i.id === parseInt(req.params.id));
  if (idx === -1) return res.status(404).json({ success: false, message: 'Item not found' });

  if (req.body.price !== undefined) req.body.price = parseFloat(req.body.price);
  items[idx] = { ...items[idx], ...req.body };
  writeDB(db);
  res.json({ success: true, data: items[idx] });
});

app.delete('/api/menu/:cat/:id', (req, res) => {
  const db = readDB();
  const items = db.menu[req.params.cat];
  if (!items) return res.status(404).json({ success: false, message: 'Category not found' });

  const idx = items.findIndex(i => i.id === parseInt(req.params.id));
  if (idx === -1) return res.status(404).json({ success: false, message: 'Item not found' });

  const removed = items.splice(idx, 1)[0];
  writeDB(db);
  res.json({ success: true, message: `Item '${removed.name}' deleted` });
});

/* ════════════════════════════════════════
   FOOTER
════════════════════════════════════════ */
app.get('/api/footer', (req, res) => {
  res.json({ success: true, data: readDB().footer });
});

app.put('/api/footer', (req, res) => {
  const db = readDB();
  db.footer = { ...db.footer, ...req.body };
  writeDB(db);
  res.json({ success: true, data: db.footer });
});

/* ════════════════════════════════════════
   ORDERS
════════════════════════════════════════ */
app.get('/api/orders', (req, res) => {
  const db = readDB();
  const { status, limit } = req.query;
  let orders = db.orders || [];
  if (status) orders = orders.filter(o => o.status === status);
  if (limit)  orders = orders.slice(-parseInt(limit));
  res.json({ success: true, count: orders.length, data: orders.reverse() });
});

app.post('/api/orders', (req, res) => {
  const db = readDB();
  const { items, total, phone, address, notes } = req.body;
  if (!items || !phone || !address)
    return res.status(400).json({ success: false, message: 'items, phone, and address are required' });

  const order = {
    id:        Date.now(),
    items,
    total:     parseFloat(total) || 0,
    phone,
    address,
    notes:     notes || '',
    status:    'pending',
    createdAt: new Date().toISOString()
  };

  if (!db.orders) db.orders = [];
  db.orders.push(order);
  writeDB(db);
  res.status(201).json({ success: true, data: order });
});

app.put('/api/orders/:id', (req, res) => {
  const db = readDB();
  const idx = (db.orders || []).findIndex(o => o.id === parseInt(req.params.id));
  if (idx === -1) return res.status(404).json({ success: false, message: 'Order not found' });

  db.orders[idx] = { ...db.orders[idx], ...req.body };
  writeDB(db);
  res.json({ success: true, data: db.orders[idx] });
});

app.delete('/api/orders/:id', (req, res) => {
  const db = readDB();
  const idx = (db.orders || []).findIndex(o => o.id === parseInt(req.params.id));
  if (idx === -1) return res.status(404).json({ success: false, message: 'Order not found' });

  db.orders.splice(idx, 1);
  writeDB(db);
  res.json({ success: true, message: 'Order deleted' });
});

/* ─── 404 handler ─── */
app.use('/api/*', (req, res) => {
  res.status(404).json({ success: false, message: 'Endpoint not found' });
});

/* ─── Start ─── */
app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════╗
║   🍽️  GOURMET API — Running on :${PORT}     ║
╠══════════════════════════════════════════╣
║  Frontend:  http://localhost:${PORT}         ║
║  Admin:     http://localhost:${PORT}/admin   ║
╠══════════════════════════════════════════╣
║  API Endpoints:                          ║
║  GET  /api/site          Full site data  ║
║  GET  /api/menu          All menu items  ║
║  GET  /api/menu/:cat     Category items  ║
║  POST /api/menu/:cat     Add item        ║
║  GET  /api/orders        Orders list     ║
║  POST /api/orders        Create order    ║
╚══════════════════════════════════════════╝
  `);
});
