const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// DB
const dbPath = path.join(__dirname, 'books.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      year INTEGER
    )
  `);
});

// Endpoints
app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.get('/books', (req, res) => {
  db.all('SELECT * FROM books ORDER BY id', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.get('/books/:id', (req, res) => {
  db.get('SELECT * FROM books WHERE id = ?', [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Not found' });
    res.json(row);
  });
});

app.post('/books', (req, res) => {
  const { id, title, author, year } = req.body;
  if (!id || !title || !author) {
    return res.status(400).json({ error: 'Faltan campos obligatorios' });
  }
  db.run(
    'INSERT INTO books(id, title, author, year) VALUES(?,?,?,?)',
    [id, title, author, year],
    function (err) {
      if (err) return res.status(400).json({ error: err.message });
      res.status(201).json({ message: `Book with id ${id} created` });
    }
  );
});

app.put('/books/:id', (req, res) => {
  const { title, author, year } = req.body;
  db.run(
    `UPDATE books
     SET title = COALESCE(?, title),
         author = COALESCE(?, author),
         year = COALESCE(?, year)
     WHERE id = ?`,
    [title, author, year, req.params.id],
    function (err) {
      if (err) return res.status(400).json({ error: err.message });
      if (this.changes === 0) return res.status(404).json({ error: 'Not found' });
      res.json({ message: `Book ${req.params.id} updated` });
    }
  );
});

app.delete('/books/:id', (req, res) => {
  db.run('DELETE FROM books WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(400).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Not found' });
    res.json({ message: `Book ${req.params.id} deleted` });
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`API running on http://0.0.0.0:${PORT}`);
});