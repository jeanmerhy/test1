import express from 'express';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import session from 'express-session';
import SQLiteStoreFactory from 'connect-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SQLiteStore = SQLiteStoreFactory(session);

declare module 'express-session' {
  interface SessionData {
    userId: any;
  }
}

const db = new Database('journal.db');

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password TEXT
  );
  CREATE TABLE IF NOT EXISTS entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    title TEXT,
    content TEXT,
    date TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(session({
    store: new SQLiteStore({ db: 'sessions.db', dir: '.' }),
    secret: 'journal-secret-key-123',
    resave: false,
    saveUninitialized: false,
    cookie: { 
      secure: false, // Set to true if using HTTPS, but for dev/preview false is safer unless configured
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 24 * 7 // 1 week
    }
  }));

  // Auth Middleware
  const isAuthenticated = (req: any, res: any, next: any) => {
    if (req.session.userId) return next();
    res.status(401).json({ error: 'Unauthorized' });
  };

  // Auth Routes
  app.post('/api/auth/signup', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Missing fields' });
    
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const stmt = db.prepare('INSERT INTO users (email, password) VALUES (?, ?)');
      const result = stmt.run(email, hashedPassword);
      req.session.userId = result.lastInsertRowid;
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: 'Email already exists' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    const user: any = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    
    if (user && await bcrypt.compare(password, user.password)) {
      req.session.userId = user.id;
      res.json({ success: true });
    } else {
      res.status(401).json({ error: 'Invalid credentials' });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    req.session.destroy(() => {
      res.json({ success: true });
    });
  });

  app.get('/api/auth/me', (req: any, res) => {
    if (req.session.userId) {
      const user: any = db.prepare('SELECT id, email FROM users WHERE id = ?').get(req.session.userId);
      res.json({ user });
    } else {
      res.json({ user: null });
    }
  });

  // Journal Routes
  app.get('/api/entries', isAuthenticated, (req: any, res) => {
    const entries = db.prepare('SELECT * FROM entries WHERE user_id = ? ORDER BY date DESC, created_at DESC').all(req.session.userId);
    res.json(entries);
  });

  app.post('/api/entries', isAuthenticated, (req: any, res) => {
    const { title, content, date } = req.body;
    const stmt = db.prepare('INSERT INTO entries (user_id, title, content, date) VALUES (?, ?, ?, ?)');
    const result = stmt.run(req.session.userId, title, content, date || new Date().toISOString().split('T')[0]);
    res.json({ id: result.lastInsertRowid });
  });

  app.put('/api/entries/:id', isAuthenticated, (req: any, res) => {
    const { title, content, date } = req.body;
    const stmt = db.prepare('UPDATE entries SET title = ?, content = ?, date = ? WHERE id = ? AND user_id = ?');
    stmt.run(title, content, date, req.params.id, req.session.userId);
    res.json({ success: true });
  });

  app.delete('/api/entries/:id', isAuthenticated, (req: any, res) => {
    const stmt = db.prepare('DELETE FROM entries WHERE id = ? AND user_id = ?');
    stmt.run(req.params.id, req.session.userId);
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
