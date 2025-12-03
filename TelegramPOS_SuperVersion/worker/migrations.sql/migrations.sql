-- TelegramPOS D1 schema and seed
BEGIN TRANSACTION;

-- users (cashiers)
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL
);

-- customers
CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  phone TEXT,
  loyalty_points INTEGER DEFAULT 0,
  allow_credit INTEGER DEFAULT 0,
  credit_limit NUMERIC DEFAULT 0.00,
  credit_balance NUMERIC DEFAULT 0.00
);

-- loyalty transactions
CREATE TABLE IF NOT EXISTS loyalty_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER REFERENCES customers(id),
  points INTEGER NOT NULL,
  type TEXT NOT NULL,
  reference TEXT,
  note TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- products
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  price NUMERIC DEFAULT 0.00,
  cost_price NUMERIC DEFAULT 0.00,
  stock NUMERIC DEFAULT 0,
  barcode TEXT
);

-- inventory movements
CREATE TABLE IF NOT EXISTS inventory_movements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER REFERENCES products(id),
  supplier_id INTEGER,
  type TEXT NOT NULL,
  quantity NUMERIC NOT NULL,
  note TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- promotions
CREATE TABLE IF NOT EXISTS promotions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE,
  type TEXT,
  value NUMERIC DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  starts_at DATETIME,
  ends_at DATETIME
);

-- orders
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER REFERENCES customers(id),
  total NUMERIC DEFAULT 0,
  payment_method TEXT,
  status TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER REFERENCES orders(id),
  product_id INTEGER REFERENCES products(id),
  product_name TEXT,
  quantity NUMERIC,
  unit_price NUMERIC,
  total NUMERIC
);

-- register sessions
CREATE TABLE IF NOT EXISTS register_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id),
  opening_cash NUMERIC DEFAULT 0,
  expected_cash NUMERIC DEFAULT 0,
  closing_cash NUMERIC,
  opened_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  closed_at DATETIME
);

-- payment methods
CREATE TABLE IF NOT EXISTS payment_methods (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  icon TEXT,
  is_active INTEGER DEFAULT 1,
  sort_order INTEGER DEFAULT 0
);

-- Seed default payment methods
INSERT OR IGNORE INTO payment_methods (id, name, icon, is_active, sort_order) VALUES
(1, 'Gotowka', 'Banknote', 1, 1),
(2, 'Karta', 'CreditCard', 1, 2),
(3, 'BLIK', 'Smartphone', 1, 3);

-- Seed default cashier (MARETTI / 1312)
INSERT OR IGNORE INTO users (id, username, password) VALUES (1, 'MARETTI', '1312');

COMMIT;
