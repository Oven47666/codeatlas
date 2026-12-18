import { code } from '@/types';

/**
 * SQL 课程的两套示例数据。知识点中的预设输出都基于这两套数据计算，
 * 建表与插入语句在 MySQL 8、PostgreSQL 与 SQLite 中均可直接执行。
 */

/** 单表示例：单表查询与聚合两个模块使用（sql-select-basics 正文中也有完整说明）。 */
export const ORDERS_SAMPLE_SQL = code`
  CREATE TABLE orders (
      id      INTEGER PRIMARY KEY,
      city    VARCHAR(20)    NOT NULL,
      amount  NUMERIC(10, 2) NOT NULL,
      status  VARCHAR(20)    NOT NULL
  );

  INSERT INTO orders (id, city, amount, status) VALUES
      (1, '上海', 120.00, 'paid'),
      (2, '北京',  85.50, 'paid'),
      (3, '上海',  60.00, 'cancelled'),
      (4, '深圳', 230.00, 'paid'),
      (5, '北京', 199.00, 'paid'),
      (6, '杭州',  99.90, 'paid'),
      (7, '深圳', 150.00, 'refunded');
`;

/** 电商示例库：客户、商品、订单与订单明细四张表，多表连接及之后的模块使用。 */
export const SHOP_SAMPLE_SQL = code`
  CREATE TABLE customers (
      id          INTEGER PRIMARY KEY,
      name        VARCHAR(20) NOT NULL,
      city        VARCHAR(20) NOT NULL,
      signup_date DATE        NOT NULL,
      referrer_id INTEGER,
      FOREIGN KEY (referrer_id) REFERENCES customers (id)
  );

  CREATE TABLE products (
      id       INTEGER PRIMARY KEY,
      name     VARCHAR(50)    NOT NULL,
      category VARCHAR(20)    NOT NULL,
      price    NUMERIC(10, 2) NOT NULL
  );

  CREATE TABLE orders (
      id          INTEGER PRIMARY KEY,
      customer_id INTEGER NOT NULL,
      order_date  DATE           NOT NULL,
      status      VARCHAR(20)    NOT NULL,
      amount      NUMERIC(10, 2) NOT NULL,
      FOREIGN KEY (customer_id) REFERENCES customers (id)
  );

  CREATE TABLE order_items (
      order_id   INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity   INTEGER        NOT NULL CHECK (quantity > 0),
      unit_price NUMERIC(10, 2) NOT NULL,
      PRIMARY KEY (order_id, product_id),
      FOREIGN KEY (order_id) REFERENCES orders (id),
      FOREIGN KEY (product_id) REFERENCES products (id)
  );

  INSERT INTO customers (id, name, city, signup_date, referrer_id) VALUES
      (1, '张三', '上海', '2026-09-02', NULL),
      (2, '李四', '北京', '2026-09-15', 1),
      (3, '王五', '上海', '2026-10-08', 1),
      (4, '赵六', '深圳', '2026-10-20', 2),
      (5, '孙七', '杭州', '2026-11-05', NULL);

  INSERT INTO products (id, name, category, price) VALUES
      (1, '静音键盘',   '外设', 199.00),
      (2, '无线鼠标',   '外设',  59.00),
      (3, '降噪耳机',   '音频', 899.00),
      (4, '显示器支架', '配件', 129.00);

  INSERT INTO orders (id, customer_id, order_date, status, amount) VALUES
      (101, 1, '2026-10-03', 'paid',       258.00),
      (102, 2, '2026-10-05', 'paid',       899.00),
      (103, 1, '2026-10-21', 'paid',        59.00),
      (104, 3, '2026-11-02', 'cancelled',  199.00),
      (105, 2, '2026-11-11', 'paid',       328.00),
      (106, 4, '2026-11-11', 'paid',      1098.00),
      (107, 1, '2026-11-25', 'paid',       129.00),
      (108, 3, '2026-12-01', 'paid',       118.00),
      (109, 4, '2026-12-03', 'refunded',   899.00),
      (110, 2, '2026-12-08', 'paid',       199.00);

  INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES
      (101, 1, 1, 199.00), (101, 2, 1, 59.00),
      (102, 3, 1, 899.00),
      (103, 2, 1, 59.00),
      (104, 1, 1, 199.00),
      (105, 4, 1, 129.00), (105, 1, 1, 199.00),
      (106, 3, 1, 899.00), (106, 1, 1, 199.00),
      (107, 4, 1, 129.00),
      (108, 2, 2, 59.00),
      (109, 3, 1, 899.00),
      (110, 1, 1, 199.00);
`;
