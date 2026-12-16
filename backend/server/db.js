
const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'marketplace.db'));

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    is_admin INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS listings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    price REAL NOT NULL CHECK(price >= 0),
    category TEXT NOT NULL,
    item_condition TEXT NOT NULL,
    image TEXT,
    sold INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS favorites (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, listing_id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    receiver_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK(sender_id != receiver_id)
  );

  CREATE INDEX IF NOT EXISTS idx_listings_user
  ON listings(user_id);

  CREATE INDEX IF NOT EXISTS idx_listings_category
  ON listings(category);

  CREATE INDEX IF NOT EXISTS idx_listings_created
  ON listings(created_at);

  CREATE INDEX IF NOT EXISTS idx_favorites_listing
  ON favorites(listing_id);

  CREATE INDEX IF NOT EXISTS idx_messages_listing
  ON messages(listing_id);

  CREATE INDEX IF NOT EXISTS idx_messages_sender
  ON messages(sender_id);

  CREATE INDEX IF NOT EXISTS idx_messages_receiver
  ON messages(receiver_id);
`);

module.exports = db;
