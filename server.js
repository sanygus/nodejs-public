const crypto = require('crypto');
const express = require('express');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;

// Пул подключений к PostgreSQL.
// Строку подключения можно переопределить через переменную окружения DATABASE_URL.
const DATABASE_URL =
  process.env.DATABASE_URL ||
  'postgres://postgres:PEo855ejIv26gldI8NLfEHib0XgE5Mlci0O0rTx7n2RRchHJ6O3taZYPtUxgaHJp@c7yuw60sn3tqw3wg1bcxuvbu:5432/postgres';

const pool = new Pool({ connectionString: DATABASE_URL });

// Создаём таблицу при старте, если её ещё нет.
async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS db_check (
      id    BIGSERIAL PRIMARY KEY,
      value TEXT NOT NULL
    )
  `);
}

// Проверка записи+чтения: пишем случайную строку и тут же читаем её обратно.
// Возвращает { db: boolean, dbError?: string }.
async function checkDb() {
  try {
    const value = crypto.randomBytes(16).toString('hex');
    const { rows } = await pool.query(
      'INSERT INTO db_check (value) VALUES ($1) RETURNING id',
      [value]
    );
    const id = rows[0].id;

    const read = await pool.query('SELECT value FROM db_check WHERE id = $1', [id]);
    const ok = read.rows.length === 1 && read.rows[0].value === value;

    return ok ? { db: true } : { db: false, dbError: 'written value not found on read-back' };
  } catch (err) {
    return { db: false, dbError: err.message };
  }
}

// Любой HTTP-метод на "/" отвечает текущим временем в UTC и статусом БД.
app.all('/', async (req, res) => {
  const dbStatus = await checkDb();
  res.json({ currentTime: new Date().toISOString(), ...dbStatus });
});

async function start() {
  try {
    await initDb();
  } catch (err) {
    // Не падаем: приложение продолжит работать, а запросы вернут db: false.
    console.error('DB init failed:', err.message);
  }

  app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

start();
