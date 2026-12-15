## UPDATE：修改已有的行

`UPDATE` 修改表中已经存在的行，结构是“改哪张表、把哪些列改成什么、改哪些行”：

```sql
UPDATE products
SET price = ROUND(price * 1.1, 2),
    category = '桌面配件'
WHERE category = '配件';

SELECT id, name, category, price
FROM products
ORDER BY id;
```

| id | name | category | price |
| --- | --- | --- | --- |
| 1 | 静音键盘 | 外设 | 199.00 |
| 2 | 无线鼠标 | 外设 | 59.00 |
| 3 | 降噪耳机 | 音频 | 899.00 |
| 4 | 显示器支架 | 桌面配件 | 141.90 |

| 部分 | 作用 | 注意 |
| --- | --- | --- |
| `UPDATE 表` | 指定要改的表 | 一次只改一张表 |
| `SET 列 = 新值, ...` | 一次可以改多列，用逗号分隔 | 右边可以引用这一行的**旧值**，如 `price * 1.1` |
| `WHERE 条件` | 只修改满足条件的行 | **省略就是修改整张表的每一行** |

“代码示例”区的 [外设类商品打九折](#snippet-sql-update-price) 是同样的写法：先用 `WHERE` 圈出外设类商品，再把它们的价格乘以 0.9。

## 最可怕的事故：忘了写 WHERE

`UPDATE` 和 `DELETE` 的 `WHERE` 是可以省略的，省略的含义是“所有行”。本意是取消 108 号订单，却漏写了 `WHERE`：

```sql
UPDATE orders SET status = 'cancelled';
```

这条语句会把 10 笔订单全部改成“已取消”，在大多数客户端默认的自动提交模式下**立即生效**，没有确认，也没有撤销。数据库不会觉得这条语句有什么问题，它只是忠实地执行了你写的内容。

### 安全修改三步法

每次执行 `UPDATE` 或 `DELETE`，都按这三步来（见“代码示例”区的 [修改前确认影响范围](#snippet-sql-update-safe)）：

| 步骤 | 做什么 | 目的 |
| --- | --- | --- |
| 1. 先查 | 用**完全相同的 `WHERE`** 写一条 `SELECT`，看看会影响哪些行、一共几行 | 确认条件圈中的正是你想改的数据 |
| 2. 在事务里改 | `BEGIN;` 之后执行修改，看客户端报告的影响行数 | 修改暂时只对当前连接可见，还有反悔的机会 |
| 3. 核对后提交 | 行数和第 1 步一致就 `COMMIT;`，不一致就 `ROLLBACK;` | 用一个数字拦住大部分事故 |

`ROLLBACK` 会撤销:term[事务]{id=sql-term-transaction}中做过的所有修改。下面在事务里“误操作”了一次，然后回滚：

```sql
BEGIN;
UPDATE orders SET status = 'cancelled';
ROLLBACK;

SELECT status, COUNT(*) AS order_count
FROM orders
GROUP BY status
ORDER BY status;
```

| status | order_count |
| --- | --- |
| cancelled | 1 |
| paid | 8 |
| refunded | 1 |

订单状态和原来完全一样：8 笔已支付、1 笔已取消、1 笔已退款。如果没有 `BEGIN`，第二行执行完就已经无法挽回了。

:::warning{title="UPDATE / DELETE 之前，先写 WHERE"}
一个实用的小习惯：写修改语句时，**先写 `WHERE` 子句，最后再补上前面的 `UPDATE ... SET`**。这样即使中途误按了回车，执行的也只是一句不完整、会报语法错误的语句。MySQL 客户端还可以用 `--safe-updates` 参数启动，它会拒绝执行不带键条件的 `UPDATE` 和 `DELETE`。
:::

## DELETE：删除行

`DELETE FROM 表 WHERE 条件` 删除满足条件的行，同样遵循“先查、在事务里删、核对后提交”的三步法。删除时最常遇到的阻碍是:term[外键]{id=sql-term-foreign-key}：还有别的数据在引用这一行时，数据库会拒绝删除。

```sql
PRAGMA foreign_keys = ON;

DELETE FROM orders WHERE id = 104;
```

```text
错误：FOREIGN KEY constraint failed
```

104 号订单还有一条订单明细引用着它，如果订单被删掉，这条明细就会指向一笔不存在的订单。正确的顺序是**先删引用它的明细，再删订单本身**：

```sql
PRAGMA foreign_keys = ON;

DELETE FROM order_items WHERE order_id = 104;
DELETE FROM orders WHERE id = 104;

SELECT COUNT(*) AS orders_left,
       (SELECT COUNT(*) FROM order_items) AS items_left
FROM orders;
```

| orders_left | items_left |
| --- | --- |
| 9 | 12 |

“代码示例”区的 [外键保护：删除仍被引用的商品](#snippet-sql-delete-fk) 展示了 PostgreSQL 中同类错误的完整提示，它会明确告诉你是哪张表的哪个外键在引用这一行。

建表时也可以把外键声明为 `REFERENCES orders (id) ON DELETE CASCADE`，删除订单时自动删除它的明细。这很方便，但也意味着一条 `DELETE` 可能连带删掉大量数据，使用前要想清楚。

### 真的要删除吗

很多业务数据其实不应该被物理删除：订单要留着对账，商品下架后历史订单还要显示它的名字，用户注销后还要保留一段时间以便申诉。常见的做法是:term[软删除]{id=sql-term-soft-delete}：

| 方式 | 做法 | 优点 | 代价 |
| --- | --- | --- | --- |
| 物理删除 | `DELETE FROM products WHERE id = 4` | 数据真正消失，表保持精简 | 无法恢复；被引用时受外键阻拦 |
| 软删除 | `UPDATE products SET is_deleted = 1 WHERE id = 4` | 可以恢复，历史数据完整 | 所有查询都要记得加 `WHERE is_deleted = 0` |

## DELETE、TRUNCATE 与 DROP

| 语句 | 删除什么 | 能否带条件 | 速度 | 表结构 |
| --- | --- | --- | --- | --- |
| `DELETE FROM t WHERE ...` | 满足条件的行 | 能 | 逐行删除，大表很慢 | 保留 |
| `TRUNCATE TABLE t` | 全部行 | 不能 | 很快，直接释放数据页 | 保留 |
| `DROP TABLE t` | 整张表，包括结构 | 不能 | 很快 | 删除 |

先看前后两种在示例库里的效果。`DELETE` 带条件，只删 101 号订单的 2 行明细，表还在：

```sql
DELETE FROM order_items WHERE order_id = 101;

SELECT COUNT(*) AS remaining_rows
FROM order_items;
```

| remaining_rows |
| --- |
| 11 |

原来 13 行明细，删掉 2 行剩 11 行。`DROP TABLE` 则连表一起删掉，之后再查询会直接报错：

```sql
DROP TABLE order_items;

SELECT COUNT(*) FROM order_items;
```

```text
no such table: order_items
```

`TRUNCATE TABLE order_items` 介于两者之间：清空全部行，但表结构保留，之后还能继续插入。PostgreSQL 和 MySQL 支持它，SQLite 没有这个语句。

清空一张千万行的表用 `TRUNCATE`（SQLite 没有这个语句，`DELETE FROM t` 不带条件时会自动做类似的优化）；只删除部分数据时，大表要按主键范围**分批**删除，避免一条语句长时间锁表、产生大量日志。

:::tip{title="让 AI 写数据修复 SQL 时"}
把要求写进提示词：“先给出用相同条件统计影响行数的 SELECT，再给出包在 BEGIN / COMMIT 之间的修改语句，并注明预期影响行数。”拿到结果后，自己先执行那条 `SELECT`，行数和你对业务的理解一致，再去执行修改。
:::

:::deep-dive{title="事务里的修改，别人什么时候能看到"}
在 `BEGIN` 和 `COMMIT` 之间做的修改，**其他连接是看不到的**，它们看到的仍然是修改前的数据；提交之后，新数据才对所有人可见。如果回滚，就像什么都没发生过。这由数据库的隔离机制保证，PostgreSQL 和 MySQL 的 InnoDB 都使用多版本并发控制（MVCC）：修改一行时并不直接覆盖旧数据，而是写入一个新版本，每个事务按照自己开始的时间点去读对应的版本。

这带来两个实际影响：

1. **事务要短**。事务修改过的行会一直被锁住，其他想修改这些行的事务只能等待。在事务中途去开会、去吃饭，可能让线上的写操作全部卡住。
2. **在 PostgreSQL 中，`UPDATE` 本质上是“标记旧版本作废 + 插入新版本”**。频繁更新的表会积累大量作废的旧版本，需要后台的 `VACUUM` 进程定期清理。

还有一个跨数据库的细节：`SET a = b, b = a` 在 PostgreSQL 和 SQLite 中会**交换**两列的值，因为右边引用的都是修改前的旧值；而 MySQL 按从左到右的顺序赋值，执行完 `a = b` 后，`b = a` 拿到的已经是新的 `a`，两列最终相同。事务与隔离级别的完整讲解见 [事务与 ACID](/learn/sql/transactions-acid)。
:::

## 在实战中练习

1. 把 108 号订单改为已取消。按三步法来：先 `SELECT` 确认只有 1 行，再在事务里修改并核对，最后提交。
2. 删除孙七这位客户。想一想为什么这次不会被外键拦住，再试着删除张三，观察结果。
3. 在事务里执行一条不带 `WHERE` 的 `DELETE FROM order_items`，查看剩余行数，然后 `ROLLBACK`，确认数据完好。

本阶段到这里就学完了，去做阶段综合实战 [会员积分库：建表、导入与安全修正](/projects/sql-case-member-points)，把建表、批量导入和安全修改串成一个完整的流程。
