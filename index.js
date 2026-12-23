const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Убираем ?sslmode=... из строки подключения, чтобы избежать конфликта с pg
const rawConnectionString = process.env.DATABASE_URL || '';
const connectionString = rawConnectionString.replace(/\?sslmode=.*$/i, '');

const pool = new Pool({
  connectionString,
  ssl: connectionString ? { rejectUnauthorized: false } : false,
});

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS books_store (
      id INTEGER PRIMARY KEY,
      data JSONB NOT NULL
    );
  `);
}

// Проверка, что сервер работает
app.get('/', (req, res) => {
  res.send('BOOKSOURCE Server is running');
});

// Получить все книги
app.get('/api/books', async (req, res) => {
  try {
    const result = await pool.query('SELECT data FROM books_store WHERE id = 1');
    if (result.rows.length > 0) {
      res.json(result.rows[0].data);
    } else {
      res.json([]);
    }
  } catch (err) {
    console.error('GET /api/books error:', err);
    res.status(500).json({ error: 'Database error', details: err.message });
  }
});

// Сохранить все книги
app.post('/api/books', async (req, res) => {
  try {
    const books = req.body;
    if (!Array.isArray(books)) {
      return res.status(400).json({ error: 'books must be an array' });
    }
    await pool.query(
      `INSERT INTO books_store (id, data) VALUES (1, $1)
       ON CONFLICT (id) DO UPDATE SET data = $1`,
      [JSON.stringify(books)]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error('POST /api/books error:', err);
    res.status(500).json({ error: 'Database error', details: err.message });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
  initDb().catch((err) => {
    console.error('DB init failed:', err.message);
  });
});
