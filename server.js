// ═══════════════════════════════════════════════
// NexaCRM — Node.js + SQLite Backend Server
// Run: node server.js
// API: http://localhost:8080
// ═══════════════════════════════════════════════

const express = require('express');
const Database = require('better-sqlite3');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 8080;
const JWT_SECRET = 'nexacrm_secret_key_2025';

// ── Middleware ──
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// ── Create uploads folder if missing ──
if (!fs.existsSync('uploads')) fs.mkdirSync('uploads');

// ═══════════════════════════════════════════════
// DATABASE SETUP (SQLite - auto creates file)
// ═══════════════════════════════════════════════
const db = new Database('database.db');

// Create all tables
db.exec(`
  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT,
    company_name TEXT,
    project_name TEXT,
    project_status TEXT DEFAULT 'Pending',
    quotation_amount REAL DEFAULT 0,
    paid_amount REAL DEFAULT 0,
    payment_status TEXT DEFAULT 'Due',
    client_username TEXT UNIQUE,
    client_password TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_type TEXT,
    file_size INTEGER,
    uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER NOT NULL,
    text TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    action TEXT NOT NULL,
    detail TEXT,
    action_type TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS enquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    service TEXT,
    message TEXT,
    status TEXT DEFAULT 'New',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER NOT NULL,
    sender TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
  );
`);

// ── Insert sample data only if empty ──
const adminCount = db.prepare('SELECT COUNT(*) as c FROM admins').get().c;
if (adminCount === 0) {
  db.prepare(`INSERT INTO admins (name, email, password) VALUES (?, ?, ?)`)
    .run('Super Admin', 'admin@gmail.com', 'admin');

  const insertClient = db.prepare(`
    INSERT INTO clients (name, email, phone, company_name, project_name, project_status, quotation_amount, paid_amount, payment_status, client_username, client_password)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertClient.run('Arjun Sharma',  'arjun@techcorp.in',       '+91 98765 43210', 'TechCorp India',       'E-Commerce Platform',         'In Progress', 150000, 75000,  'Partial', 'arjun',   'arjun123');
  insertClient.run('Priya Nair',    'priya@startup.io',         '+91 87654 32109', 'StartupIO',            'Mobile App Development',      'Pending',     80000,  0,      'Due',     'priya',   'priya123');
  insertClient.run('Ravi Kumar',    'ravi@enterprise.com',      '+91 76543 21098', 'Enterprise Solutions', 'ERP Integration',             'Completed',   300000, 300000, 'Paid',    'ravi',    'ravi123');
  insertClient.run('Meera Pillai',  'meera@cloudtech.co',       '+91 65432 10987', 'CloudTech',            'Cloud Migration',             'In Progress', 200000, 120000, 'Partial', 'meera',   'meera123');
  insertClient.run('Sanjay Patel',  'sanjay@digitalagency.com', '+91 54321 09876', 'Digital Agency',       'Digital Marketing Dashboard', 'Completed',   60000,  60000,  'Paid',    'sanjay',  'sanjay123');
  insertClient.run('Kavitha Raj',   'kavitha@fintech.io',       '+91 43210 98765', 'FinTech Solutions',    'Payment Gateway Integration', 'Pending',     120000, 0,      'Due',     'kavitha', 'kavitha123');
  insertClient.run('Deepak Menon',  'deepak@healthtech.in',     '+91 32109 87654', 'HealthTech India',     'Hospital Management System',  'In Progress', 500000, 250000, 'Partial', 'deepak',  'deepak123');

  const insertActivity = db.prepare(`INSERT INTO activity_logs (action, detail, action_type) VALUES (?, ?, ?)`);
  insertActivity.run('Client Added',    'Arjun Sharma from TechCorp India',           'client');
  insertActivity.run('Payment Updated', '₹75,000 received from TechCorp India',       'payment');
  insertActivity.run('Client Added',    'Ravi Kumar from Enterprise Solutions',        'client');
  insertActivity.run('Project Completed','ERP Integration marked as completed',        'project');
  insertActivity.run('Payment Received', '₹3,00,000 fully paid by Enterprise Solutions','payment');

  const insertNote = db.prepare(`INSERT INTO notes (client_id, text) VALUES (?, ?)`);
  insertNote.run(1, 'Client prefers weekly status updates via email. Follow up on payment by end of month.');
  insertNote.run(2, 'Initial discovery call done. Awaiting signed agreement. Budget is flexible.');
  insertNote.run(3, 'Project delivered successfully. Client is very satisfied. Ask for referral.');

  console.log('✅ Sample data inserted!');
}

// ═══════════════════════════════════════════════
// HELPER — Log Activity
// ═══════════════════════════════════════════════
function logActivity(action, detail, type) {
  db.prepare(`INSERT INTO activity_logs (action, detail, action_type) VALUES (?, ?, ?)`)
    .run(action, detail, type);
}

// ═══════════════════════════════════════════════
// HELPER — Auth Middleware (JWT check)
// ═══════════════════════════════════════════════
function authMiddleware(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) return res.status(401).json({ message: 'No token provided' });
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // has role: 'admin' or 'client'
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

// Admin only middleware
function adminOnly(req, res, next) {
  if (req.user && req.user.role === 'admin') return next();
  return res.status(403).json({ message: 'Admin access required' });
}

// ═══════════════════════════════════════════════
// FILE UPLOAD CONFIG (Multer)
// ═══════════════════════════════════════════════
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => {
    const unique = Date.now() + '_' + file.originalname.replace(/\s/g, '_');
    cb(null, unique);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.doc', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error('Only PDF and DOC files allowed'));
  }
});

// ═══════════════════════════════════════════════
// ROUTES — AUTH
// ═══════════════════════════════════════════════

// POST /api/auth/login  — handles both admin and client login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ message: 'Email and password required' });

  // Check admin first
  const admin = db.prepare('SELECT * FROM admins WHERE email = ?').get(email);
  if (admin && admin.password === password) {
    const token = jwt.sign({ id: admin.id, email: admin.email, role: 'admin', name: admin.name }, JWT_SECRET, { expiresIn: '24h' });
    return res.json({ token, role: 'admin', name: admin.name, email: admin.email });
  }

  // Check client credentials (username or email login)
  const client = db.prepare('SELECT * FROM clients WHERE (client_username = ? OR email = ?)').get(email, email);
  if (client && client.client_password === password) {
    const token = jwt.sign({ id: client.id, email: client.email, role: 'client', name: client.name }, JWT_SECRET, { expiresIn: '24h' });
    return res.json({ token, role: 'client', name: client.name, email: client.email, clientId: client.id });
  }

  return res.status(401).json({ message: 'Invalid username or password' });
});

// GET /api/auth/me — get current user info
app.get('/api/auth/me', authMiddleware, (req, res) => {
  res.json(req.user);
});

// GET /api/client/dashboard — client sees only their own data
app.get('/api/client/dashboard', authMiddleware, (req, res) => {
  if (req.user.role !== 'client') return res.status(403).json({ message: 'Client access only' });
  const client   = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.user.id);
  const notes    = db.prepare('SELECT * FROM notes WHERE client_id = ? ORDER BY created_at DESC').all(req.user.id);
  const docs     = db.prepare('SELECT * FROM documents WHERE client_id = ? ORDER BY uploaded_at DESC').all(req.user.id);
  if (!client) return res.status(404).json({ message: 'Client not found' });
  // Remove password from response
  const { client_password, ...safeClient } = client;
  res.json({ client: safeClient, notes, documents: docs });
});

// POST /api/auth/logout
app.post('/api/auth/logout', (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

// ═══════════════════════════════════════════════
// ROUTES — CLIENTS
// ═══════════════════════════════════════════════

// GET /api/clients
app.get('/api/clients', authMiddleware, (req, res) => {
  const { search, status, payment } = req.query;
  let query = 'SELECT * FROM clients';
  let params = [];

  if (search) {
    query += ` WHERE (name LIKE ? OR email LIKE ? OR company_name LIKE ? OR project_name LIKE ?)`;
    const s = `%${search}%`;
    params = [s, s, s, s];
  } else if (status) {
    query += ' WHERE project_status = ?';
    params = [status];
  } else if (payment) {
    query += ' WHERE payment_status = ?';
    params = [payment];
  }

  query += ' ORDER BY created_at DESC';
  const clients = db.prepare(query).all(...params);
  res.json(clients);
});

// GET /api/clients/dashboard-stats
app.get('/api/clients/dashboard-stats', authMiddleware, (req, res) => {
  const stats = db.prepare(`
    SELECT
      COUNT(*) as totalClients,
      COALESCE(SUM(paid_amount), 0) as totalRevenue,
      COALESCE(SUM(quotation_amount - paid_amount), 0) as pendingPayments,
      COUNT(CASE WHEN project_status = 'In Progress' THEN 1 END) as activeProjects
    FROM clients
  `).get();
  res.json(stats);
});

// GET /api/clients/:id
app.get('/api/clients/:id', authMiddleware, (req, res) => {
  const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id);
  if (!client) return res.status(404).json({ message: 'Client not found' });
  res.json(client);
});

// POST /api/clients
app.post('/api/clients', authMiddleware, (req, res) => {
  const { name, email, phone, company_name, project_name, project_status, quotation_amount, paid_amount, payment_status, client_username, client_password } = req.body;
  if (!name || !email) return res.status(400).json({ message: 'Name and email are required' });

  // Auto-generate username if not provided
  const autoUsername = client_username || name.toLowerCase().split(' ')[0] + Math.floor(Math.random()*100);
  const autoPassword = client_password || name.toLowerCase().split(' ')[0] + '123';

  try {
    const result = db.prepare(`
      INSERT INTO clients (name, email, phone, company_name, project_name, project_status, quotation_amount, paid_amount, payment_status, client_username, client_password)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(name, email, phone || '', company_name || '', project_name || '',
           project_status || 'Pending', quotation_amount || 0, paid_amount || 0, payment_status || 'Due',
           autoUsername, autoPassword);

    const newClient = db.prepare('SELECT * FROM clients WHERE id = ?').get(result.lastInsertRowid);
    logActivity('Client Added', `${name} from ${company_name || 'Unknown'}`, 'client');
    res.status(201).json(newClient);
  } catch (err) {
    if (err.message.includes('UNIQUE')) return res.status(400).json({ message: 'Email or username already exists' });
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/clients/:id
app.put('/api/clients/:id', authMiddleware, (req, res) => {
  const { name, email, phone, company_name, project_name, project_status, quotation_amount, paid_amount, payment_status, client_username, client_password } = req.body;
  const existing = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ message: 'Client not found' });

  db.prepare(`
    UPDATE clients SET
      name = ?, email = ?, phone = ?, company_name = ?, project_name = ?,
      project_status = ?, quotation_amount = ?, paid_amount = ?, payment_status = ?,
      client_username = ?, client_password = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(name, email, phone, company_name, project_name,
         project_status, quotation_amount, paid_amount, payment_status,
         client_username || existing.client_username,
         client_password || existing.client_password,
         req.params.id);

  logActivity('Client Updated', `${name} — profile updated`, 'client');
  const updated = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id);
  res.json(updated);
});

// DELETE /api/clients/:id
app.delete('/api/clients/:id', authMiddleware, (req, res) => {
  const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id);
  if (!client) return res.status(404).json({ message: 'Client not found' });

  db.prepare('DELETE FROM clients WHERE id = ?').run(req.params.id);
  logActivity('Client Deleted', `${client.name} removed from system`, 'client');
  res.status(204).send();
});

// ═══════════════════════════════════════════════
// ROUTES — DOCUMENTS
// ═══════════════════════════════════════════════

// GET /api/documents
app.get('/api/documents', authMiddleware, (req, res) => {
  const docs = db.prepare(`
    SELECT d.*, c.name as client_name, c.company_name
    FROM documents d
    LEFT JOIN clients c ON d.client_id = c.id
    ORDER BY d.uploaded_at DESC
  `).all();
  res.json(docs);
});

// GET /api/documents/client/:clientId
app.get('/api/documents/client/:clientId', authMiddleware, (req, res) => {
  const docs = db.prepare('SELECT * FROM documents WHERE client_id = ? ORDER BY uploaded_at DESC')
    .all(req.params.clientId);
  res.json(docs);
});

// POST /api/documents/upload
app.post('/api/documents/upload', authMiddleware, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
  const { clientId, title } = req.body;
  if (!clientId || !title) return res.status(400).json({ message: 'clientId and title required' });

  const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(clientId);
  if (!client) return res.status(404).json({ message: 'Client not found' });

  const result = db.prepare(`
    INSERT INTO documents (client_id, title, file_name, file_path, file_type, file_size)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(clientId, title, req.file.originalname, req.file.filename, req.file.mimetype, req.file.size);

  logActivity('File Uploaded', `"${title}" uploaded for ${client.name}`, 'file');
  const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(doc);
});

// GET /api/documents/:id/download
app.get('/api/documents/:id/download', authMiddleware, (req, res) => {
  const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(req.params.id);
  if (!doc) return res.status(404).json({ message: 'Document not found' });

  const filePath = path.join(__dirname, 'uploads', doc.file_path);
  if (!fs.existsSync(filePath)) return res.status(404).json({ message: 'File not found on server' });

  res.download(filePath, doc.file_name);
});

// DELETE /api/documents/:id
app.delete('/api/documents/:id', authMiddleware, (req, res) => {
  const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(req.params.id);
  if (!doc) return res.status(404).json({ message: 'Document not found' });

  const filePath = path.join(__dirname, 'uploads', doc.file_path);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

  db.prepare('DELETE FROM documents WHERE id = ?').run(req.params.id);
  res.status(204).send();
});

// ═══════════════════════════════════════════════
// ROUTES — NOTES
// ═══════════════════════════════════════════════

// GET /api/notes
app.get('/api/notes', authMiddleware, (req, res) => {
  const notes = db.prepare(`
    SELECT n.*, c.name as client_name, c.company_name
    FROM notes n
    LEFT JOIN clients c ON n.client_id = c.id
    ORDER BY n.created_at DESC
  `).all();
  res.json(notes);
});

// GET /api/notes/client/:clientId
app.get('/api/notes/client/:clientId', authMiddleware, (req, res) => {
  const notes = db.prepare('SELECT * FROM notes WHERE client_id = ? ORDER BY created_at DESC')
    .all(req.params.clientId);
  res.json(notes);
});

// POST /api/notes
app.post('/api/notes', authMiddleware, (req, res) => {
  const { clientId, text } = req.body;
  if (!clientId || !text) return res.status(400).json({ message: 'clientId and text required' });

  const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(clientId);
  if (!client) return res.status(404).json({ message: 'Client not found' });

  const result = db.prepare('INSERT INTO notes (client_id, text) VALUES (?, ?)').run(clientId, text);
  logActivity('Note Added', `Note added for ${client.name}`, 'client');
  const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(note);
});

// DELETE /api/notes/:id
app.delete('/api/notes/:id', authMiddleware, (req, res) => {
  db.prepare('DELETE FROM notes WHERE id = ?').run(req.params.id);
  res.status(204).send();
});

// ═══════════════════════════════════════════════
// ROUTES — ACTIVITY LOG
// ═══════════════════════════════════════════════

// GET /api/activity
app.get('/api/activity', authMiddleware, (req, res) => {
  const logs = db.prepare('SELECT * FROM activity_logs ORDER BY created_at DESC').all();
  res.json(logs);
});

// GET /api/activity/recent
app.get('/api/activity/recent', authMiddleware, (req, res) => {
  const logs = db.prepare('SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT 10').all();
  res.json(logs);
});

// ═══════════════════════════════════════════════
// ROUTES — ENQUIRIES
// ═══════════════════════════════════════════════

// GET /api/enquiries
app.get('/api/enquiries', authMiddleware, (req, res) => {
  const rows = db.prepare('SELECT * FROM enquiries ORDER BY created_at DESC').all();
  res.json(rows);
});

// POST /api/enquiries
app.post('/api/enquiries', authMiddleware, (req, res) => {
  const { name, email, phone, service, message, status } = req.body;
  if (!name) return res.status(400).json({ message: 'Name is required' });
  const result = db.prepare(`INSERT INTO enquiries (name, email, phone, service, message, status) VALUES (?, ?, ?, ?, ?, ?)`)
    .run(name, email||'', phone||'', service||'', message||'', status||'New');
  logActivity('Enquiry Added', `${name} enquired about ${service||'services'}`, 'client');
  res.status(201).json(db.prepare('SELECT * FROM enquiries WHERE id = ?').get(result.lastInsertRowid));
});

// PUT /api/enquiries/:id
app.put('/api/enquiries/:id', authMiddleware, (req, res) => {
  const { name, email, phone, service, message, status } = req.body;
  db.prepare(`UPDATE enquiries SET name=?,email=?,phone=?,service=?,message=?,status=? WHERE id=?`)
    .run(name, email, phone, service, message, status, req.params.id);
  res.json(db.prepare('SELECT * FROM enquiries WHERE id = ?').get(req.params.id));
});

// DELETE /api/enquiries/:id
app.delete('/api/enquiries/:id', authMiddleware, (req, res) => {
  db.prepare('DELETE FROM enquiries WHERE id = ?').run(req.params.id);
  res.status(204).send();
});

// ═══════════════════════════════════════════════
// ROUTES — MESSAGES
// ═══════════════════════════════════════════════

// GET /api/messages/:clientId — get all messages for a client
app.get('/api/messages/:clientId', authMiddleware, (req, res) => {
  const rows = db.prepare('SELECT * FROM messages WHERE client_id = ? ORDER BY created_at ASC').all(req.params.clientId);
  res.json(rows);
});

// GET /api/messages — get all clients who have messages (for admin sidebar)
app.get('/api/messages', authMiddleware, (req, res) => {
  const rows = db.prepare(`
    SELECT c.id, c.name, c.company_name,
           COUNT(m.id) as msg_count,
           MAX(m.created_at) as last_message
    FROM clients c
    LEFT JOIN messages m ON c.id = m.client_id
    GROUP BY c.id ORDER BY last_message DESC NULLS LAST
  `).all();
  res.json(rows);
});

// POST /api/messages — send a message
app.post('/api/messages', authMiddleware, (req, res) => {
  const { client_id, content } = req.body;
  const sender = req.user.role === 'admin' ? 'admin' : 'client';
  if (!client_id || !content) return res.status(400).json({ message: 'client_id and content required' });
  const result = db.prepare('INSERT INTO messages (client_id, sender, content) VALUES (?, ?, ?)')
    .run(client_id, sender, content);
  res.status(201).json(db.prepare('SELECT * FROM messages WHERE id = ?').get(result.lastInsertRowid));
});

// ═══════════════════════════════════════════════
// START SERVER
// ═══════════════════════════════════════════════
app.listen(PORT, () => {
  console.log('');
  console.log('╔══════════════════════════════════════╗');
  console.log('║   NexaCRM Backend is RUNNING! 🚀     ║');
  console.log('╠══════════════════════════════════════╣');
  console.log(`║   API: http://localhost:${PORT}         ║`);
  console.log('║   Login: admin@nexacrm.io            ║');
  console.log('║   Pass:  admin123                    ║');
  console.log('╚══════════════════════════════════════╝');
  console.log('');
});
