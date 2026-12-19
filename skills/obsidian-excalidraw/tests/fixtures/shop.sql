-- shop schema
CREATE TABLE users (
  id BIGSERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  note TEXT DEFAULT 'a, b (c)'
);
CREATE TABLE IF NOT EXISTS "public"."profiles" (
  user_id BIGINT PRIMARY KEY REFERENCES users(id),
  nickname TEXT
);
CREATE TABLE orders (
  id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  total NUMERIC(10, 2) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE TABLE products (id BIGINT PRIMARY KEY, name TEXT, price NUMERIC(10,2));
CREATE TABLE order_items (
  order_id BIGINT, product_id BIGINT REFERENCES products(id), qty INT CHECK (qty > 0),
  PRIMARY KEY (order_id, product_id)
);
ALTER TABLE ONLY order_items ADD CONSTRAINT fk_o FOREIGN KEY (order_id) REFERENCES orders(id);
