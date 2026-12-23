const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false,
});

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS books_store (
      id INTEGER PRIMARY KEY,
      data JSONB NOT NULL
    );
  `);
}

app.get('/api/books', async (req, res) => {
  try {
    const result = await pool.query('SELECT data FROM books_store WHERE id = 1');
    res.json(result.rows.length > 0 ? result.rows[0].data : []);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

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
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

app.get('/', (req, res) => {
  res.send('BOOKSOURCE Server is running');
});

initDb()
  .then(() => {
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('DB init failed:', err);
    app.listen(PORT, () => console.log(`Server running without DB init on ${PORT}`));
  });