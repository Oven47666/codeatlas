# CodeAtlas content review

[Interactive report](https://oven47666.github.io/codeatlas/CodeAtlas-review.html) · [CodeAtlas](https://oven47666.github.io/codeatlas/)

16 December 2026 · [Revision f7a14a0](https://github.com/oven47666/codeatlas/commit/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9)

Keep the core routes. Repair the examples that teach unsafe edits or silently change results before expanding the advanced catalog. The clearest failure is the transaction cheat sheet. Following it with the course accounts turns a combined balance of 600 into 400.

| Subject | Core articles | Pending articles | Projects¹ | Core lessons + projects | Combined² |
| --- | --- | --- | --- | --- | --- |
| Python | 20 / 20 | 30 | 8 + 3 | 13h + 5h 30m | 18h 30m |
| SQL | 14 / 14 | 29 | 5 + 3 | 7h 15m + 3h 05m | 10h 20m |
| Combined | 34 / 34 | 59 | 13 + 6 | 20h 15m + 8h 35m | 28h 50m |

¹ Core projects plus extension projects. ² Uses the site’s own estimates and assumes each core project is additional. These are planning figures. Learner completion times were not measured.

### What works

All 34 core lessons have an article, a guided introduction, at least one annotated snippet, a debugging exercise, pitfalls and a self-check. Every core stage has a project. Keep the SQL join example that shows exactly how a correct total of 4,186 turns into 5,870 after a one-to-many join. I reproduced both totals.

[Join example](https://oven47666.github.io/codeatlas/#/learn/sql/inner-join) · [Python verification lesson](https://oven47666.github.io/codeatlas/#/learn/python/minimal-verification)

### Where depth drops

The full route contains the core plus 59 additional lessons. All 59 have examples, references, pitfalls and checklists. None has a published main article. Only 9 of the 59 have a debugging challenge and 20 point to a project through caseIds. The roadmap labels pending pages. Keep that distinction visible when following links from articles.

[Python route](https://oven47666.github.io/codeatlas/#/learn/python?track=full) · [SQL route](https://oven47666.github.io/codeatlas/#/learn/sql?track=full) · [Publishing status](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/src/pages/LessonPage.tsx#L214-L217)

### Where beginners may stall

I counted 27 Markdown links from 22 core articles to 20 distinct lessons with a pending article. These are valid destinations, often optional. Give each a two-sentence explanation at the link, especially for copying, secrets, transactions and subqueries. Label links that go beyond the current route.

[List slicing](https://oven47666.github.io/codeatlas/#/learn/python/list-tuple) · [Aggregation](https://oven47666.github.io/codeatlas/#/learn/sql/aggregate-functions) · [API calls](https://oven47666.github.io/codeatlas/#/learn/python/requests-api)

## Correction list

P1 covers high-impact errors in data or safeguards. P2 covers misleading results and blocked exercises. P3 covers qualifications and unhandled edge cases. Severity is an editorial judgment.

### F01 · P1 · The transfer commits only the debit

[事务与行锁](https://oven47666.github.io/codeatlas/#/cheatsheets?subject=sql&track=full#cs-sql-cs-transaction) · SQL · Extension · Cheat sheet · Tested

With the lesson’s accounts at 500 and 100, the six-line block saves after the debit, rolls back the credit and commits. I got 300 and 100. The combined balance falls from 600 to 400. The savepoint syntax works exactly as written, which makes this a dangerous example to copy.

**Suggested Chinese edit**

把保存点放在两笔更新之前。回滚练习应恢复原余额，成功转账应同时完成扣款和入账。两条路径都要核对总余额。

**Acceptance check**

Move SAVEPOINT before_transfer ahead of both updates. I verified that rolling back to it restores (500, 100) and that keeping both updates yields (300, 300). Check both account IDs, both balances and a total of 600.

[cheatsheets.ts L1049-1054](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/cheatsheets.ts#L1049-L1054) · [Accounts fixture](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/lessons/internals.ts#L3-L10) · [SQLite savepoints](https://www.sqlite.org/lang_savepoint.html)

### F02 · P1 · The safe-update template commits before the learner can review it

[红线 1 & 2：UPDATE / DELETE 前先同条件 SELECT 预检 + 事务包裹](https://oven47666.github.io/codeatlas/#/cheatsheets?subject=sql#cs-sql-cs-safe-dml-precheck) · SQL · Core · Cheat sheet · Tested

The first query previews a row, but running the whole block changes order 104 from 199 to 0 and closes the transaction. The rollback is a comment. A row-count instruction in a comment cannot pause a script.

**Suggested Chinese edit**

练习默认以 ROLLBACK 结束。在事务内按主键核对修改前后的记录和影响行数，确认无误后再单独演示提交。

**Acceptance check**

Run the entire practice block, then verify order 104 is still 199. Keep a separate commit exercise that makes the learner confirm which ID changed and its expected old value.

[cheatsheets.ts L26-55](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/cheatsheets.ts#L26-L55) · [SQLite transactions](https://www.sqlite.org/lang_transaction.html)

### F03 · P1 · The same foreign-key exercise teaches two incorrect expectations

[CREATE TABLE 与约束](https://oven47666.github.io/codeatlas/#/learn/sql/create-table) · SQL · Core · Lesson · Source + docs

MySQL 8.0 parses and ignores the four inline REFERENCES clauses in the shop fixture. The lesson promises that customer 99 will be rejected on InnoDB. In the opposite direction, removing the PRAGMA in the CodeAtlas SQLite exercise leaves checks enabled because the runner already turned them on. The relational-model lesson mentions this correctly.

**Suggested Chinese edit**

MySQL 8.0 请使用表级 FOREIGN KEY (customer_id) REFERENCES customers(id)，其他外键同理。本站每次运行已开启 SQLite 外键检查，用 PRAGMA foreign_keys 查看当前值。

**Acceptance check**

Inspect SHOW CREATE TABLE orders on MySQL 8.0 after changing the DDL. Verify that order 111 for customer 99 is rejected. In a fresh CodeAtlas run, verify PRAGMA foreign_keys returns 1 even without the article’s first line.

[sql-create-table.md L74-87](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/articles/sql-create-table.md#L74-L87) · [datasets.ts L28-56](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/datasets.ts#L28-L56) · [modify.ts L181](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/lessons/modify.ts#L181) · [Sandbox L68](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/src/adapters/runner/sql-sandbox-core.ts#L68) · [MySQL 8.0 DDL](https://dev.mysql.com/doc/refman/8.0/en/create-table.html) · [SQLite foreign keys](https://www.sqlite.org/foreignkeys.html)

### F04 · P1 · An unmatched product silently removes ¥398 from one report

[多区域订单表自动清洗与汇总](https://oven47666.github.io/codeatlas/#/projects/py-case-multi-sheet-cleaning?track=full) · Python · Extension · Project · Tested

Change 华东!C2 for order E001 to X-99 while retaining its unit price of 199. The script reports zero pending rows. Detail and monthly totals remain ¥3,287, but the category subtotal falls to ¥2,889. The join checks uniqueness and the code checks price. It never checks that the category matched.

**Suggested Chinese edit**

合并时加 indicator=True，单独检查未匹配商品和空品类。列出异常订单号并暂停导出。按分核对明细、区域月度和品类三张表的金额。

**Acceptance check**

The unmodified workbook should reconcile at ¥3,287 on every sheet. With X-99, flag E001 before publishing a workbook. Keep the existing missing-price test for E004 as a separate case.

[cases.ts L1156-1189](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/cases.ts#L1156-L1189) · [pandas groupby](https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.groupby.html)

### F05 · P1 · A negative limit bypasses the 100-product maximum

[带校验与持久化的商品 REST API](https://oven47666.github.io/codeatlas/#/projects/py-case-validated-api?track=full) · Python · Extension · Project · Tested

Using the supplied FastAPI app and TestClient with 101 products, GET /products?limit=-1 returned HTTP 200 with 101 products. Query(le=100) accepts negative integers and SQLite treats a negative LIMIT as unlimited. The hint also promises test isolation from StaticPool, which shares one connection.

**Suggested Chinese edit**

本练习把每页数量限定为 1 到 100，使用 Query(ge=1, le=100)。每个测试创建独立的内存库，避免复用上一次的商品。

**Acceptance check**

I tested the proposed positive range. Values −1, 0 and 101 returned 422. Values 1 and 100 returned exactly 1 and 100 items. If zero is intentional, use ge=0 and document that choice.

[cases.ts L1237-1246](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/cases.ts#L1237-L1246) · [cases.ts L1308-1312](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/cases.ts#L1308-L1312) · [SQLite LIMIT](https://www.sqlite.org/lang_select.html#the_limit_clause) · [SQLAlchemy pooling](https://docs.sqlalchemy.org/en/20/dialects/sqlite.html#using-a-memory-database-in-multiple-threads)

### F06 · P1 · A seven-day chart averages seven sales rows

[交互式销售数据看板](https://oven47666.github.io/codeatlas/#/projects/py-case-sales-dashboard?track=full) · Python · Extension · Project · Tested

Filter the supplied data to 上海 for 1–30 November 2026. The grouped series contains only 28 dates. On 30 November the code shows ¥968.57 because it includes 23 November and skips the 25th. The 24–30 November average is ¥858.00 if a day without orders means zero.

**Suggested Chinese edit**

先确认无订单日记为零，再按日补齐日期索引并计算七日均值。数据缺报应单独标记。需要完整七日窗口时，查询范围向前扩六天再裁剪。

**Acceptance check**

Check for 30 displayed dates, a zero on 25 November and 858.00 on 30 November. Specify whether the first six dates use partial windows. I tested the data calculation separately from Streamlit.

[cases.ts L1338](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/cases.ts#L1338) · [cases.ts L1414-1426](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/cases.ts#L1414-L1426) · [pandas rolling](https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.rolling.html)

### F07 · P2 · Integer division changes the voucher count

[常用内置函数：字符串、数值、日期与空值处理](https://oven47666.github.io/codeatlas/#/learn/sql/builtin-functions) · SQL · Core · Lesson · Tested

The article uses CEIL(amount / 50) on two fractional prices, and both displayed answers are correct. Applying it to all seven orders under SQLite gives too few vouchers for IDs 1, 3, 4 and 5 when the task is to cover the full amount. For 120 the expression returns 2. The division already truncated the fraction.

**Suggested Chinese edit**

每张券最多抵 50 元，覆盖全额需要 CEIL(amount / 50.0) 张。若规则是每满 50 元可用一张，计算可用张数应改用 FLOOR(amount / 50.0)。

**Acceptance check**

Include ID 1 alongside IDs 2 and 6. The coverage counts should be 3, 2 and 2. Show typeof(amount) and both division expressions side by side.

[sql-builtin-functions.md L84-121](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/articles/sql-builtin-functions.md#L84-L121) · [SQLite arithmetic](https://www.sqlite.org/lang_expr.html#operators_and_parse_affecting_attributes) · [SQLite storage types](https://www.sqlite.org/datatype3.html#type_affinity)

### F08 · P2 · The alternative average in the hint loses a fraction

[城市销售日报：分组统计与筛选](https://oven47666.github.io/codeatlas/#/projects/sql-case-city-sales) · SQL · Core · Project · Tested

The reference answer uses AVG correctly. Add a paid Shanghai order of 121 beside the existing 120. The suggested SUM(amount) / COUNT(*) gives 120 in SQLite and AVG gives 120.5. A NUMERIC declaration also permits a floating-point result of 0.30000000000000004 for 0.10 plus 0.20.

**Suggested Chinese edit**

本题直接使用 ROUND(AVG(amount), 2)。SQLite 的 NUMERIC 不保证十进制定点精度，精确对账可用整数分存储，展示时再换算成元。

**Acceptance check**

Add the second Shanghai order and require 120.50. Explain the difference between storage, calculation and display rounding. Keep the existing SQLite nuance from the data-types article.

[cases.ts L405-411](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/cases.ts#L405-L411) · [cases.ts L496-500](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/cases.ts#L496-L500) · [glossary.ts L278](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/glossary.ts#L278) · [SQLite storage types](https://www.sqlite.org/datatype3.html#type_affinity) · [SQLite aggregates](https://sqlite.org/lang_aggfunc.html)

### F09 · P2 · The savepoint example stops before its advertised recovery

[事务与 ACID](https://oven47666.github.io/codeatlas/#/learn/sql/transactions-acid?track=full) · SQL · Extension · Lesson · Tested

The point of the example is to recover an order after a bad detail. The actual runner stops at statement 4 on quantity = 0, before ROLLBACK TO. Its displayed success row cannot be reached. The PostgreSQL overdraft example separately assumes the previous run’s accounts table, which a fresh sandbox lacks.

**Suggested Chinese edit**

把约束失败和保存点恢复拆成两题。先写入合法但数量有误的 2 件，回到保存点，再写入 1 件。约束失败题单独标明预期错误和数据库。

**Acceptance check**

I reran the recovery example with quantity 2 at the first insert. The last row was (111, 59, 1). Mark the overdraft example PostgreSQL-only, provide its starting balances and explicitly handle failed statements.

[internals.ts L75-137](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/lessons/internals.ts#L75-L137) · [Runner L85–115](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/src/adapters/runner/sql-sandbox-core.ts#L85-L115) · [SQLite on conflict](https://www.sqlite.org/lang_conflict.html) · [SQLite savepoints](https://www.sqlite.org/lang_savepoint.html)

### F10 · P2 · The first concurrency examples lack their starting tables

[隔离级别与锁](https://oven47666.github.io/codeatlas/#/learn/sql/isolation-locks?track=full) · SQL · Extension · Lesson · Tested

In fresh runs, the SQLite transaction refers to accounts and both stock examples refer to inventory. Neither table exists in the default shop database. The two-session example is a transcript, yet the general setup article promises a live result for every example.

**Suggested Chinese edit**

每个例子都要说明数据库和初始数据。为 accounts 和 inventory 提供独立建表脚本。并发时序图标注为两连接演示，单连接示例只验证计算结果。

**Acceptance check**

Seed product 1 with stock 10. Two sequential decrements should end at 8. Explicitly mark an interleaving illustration as a transcript and test it separately with two sessions.

[internals.ts L182-262](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/lessons/internals.ts#L182-L262) · [Sandbox setup](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/src/adapters/runner/sqljs-code-runner.ts#L137-L161) · [sql-practice-env.md L16](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/articles/sql-practice-env.md#L16) · [SQLite on conflict](https://www.sqlite.org/lang_conflict.html)

### F11 · P2 · The integer rating constraint accepts 3.5

[商品评价：表结构设计与慢查询优化](https://oven47666.github.io/codeatlas/#/projects/sql-case-schema-tuning?track=full) · SQL · Extension · Project · Tested

The specification only permits whole numbers from 1 to 5. In SQLite, setting review 1 to 3.5 succeeds and typeof(rating) is real. The range check alone cannot enforce the five allowed values.

**Suggested Chinese edit**

评分列保留 NOT NULL，并使用 CHECK (rating IN (1, 2, 3, 4, 5))。另行说明已取消的订单能否评价，外键只能验证订单明细和买家关系。

**Acceptance check**

Accept 1 and 5. Reject 0, 3.5, 6 and NULL. Decide how to handle cancelled order 104, which currently allows its buyer to review product 1.

[cases.ts L918-921](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/cases.ts#L918-L921) · [cases.ts L959-977](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/cases.ts#L959-L977) · [SQLite storage types](https://www.sqlite.org/datatype3.html#type_affinity)

### F12 · P2 · The log archiver crashes on a normal empty result

[按月份归档历史日志](https://oven47666.github.io/codeatlas/#/projects/py-case-log-archive) · Python · Core · Project · Tested

With just app-2026-12-01.log and no archive directory, the script prints zero archived files and raises FileNotFoundError. It also moved a directory named app-2026-11-29.log and accepted app-20261130.log, outside the required filename format.

**Suggested Chinese edit**

扫描前创建归档根目录。只处理普通文件，解析日期后再核对 path.name == f"app-{log_date.isoformat()}.log"。目标文件已存在时报告冲突。

**Acceptance check**

Test a fresh directory, a cutoff-day file, a matching directory, a compact date and a second run. A no-op run should finish with zero moves, keeping all unrelated files in place.

[cases.ts L714-717](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/cases.ts#L714-L717) · [cases.ts L756-773](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/cases.ts#L756-L773) · [Python ISO dates](https://docs.python.org/3/library/datetime.html#datetime.date.fromisoformat)

### F13 · P2 · The inventory grading rule omits opening stock

[小店库存台账：用类与 dataclass 管理商品](https://oven47666.github.io/codeatlas/#/projects/py-case-stock-ledger) · Python · Core · Project · Tested

The supplied movements sum to −4, 0 and 2 for K-01, M-02 and C-03. The actual closing stocks are 6, 3 and 2. Opening quantities of 10, 3 and 0 explain the discrepancy.

**Suggested Chinese edit**

按商品核对期末库存。期末库存等于期初库存加本期流水变动量之和。拒绝的销售不得改变库存或增加流水。

**Acceptance check**

Keep the current three movement records and test the equation per SKU. Alternatively, record both nonzero opening balances and update the sample movement count to five.

[cases.ts L281-322](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/cases.ts#L281-L322) · [cases.ts L866](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/cases.ts#L866)

### F14 · P2 · Grouping by display name merges unrelated customers

[SQLAlchemy 2.0：用 ORM 访问数据库](https://oven47666.github.io/codeatlas/#/learn/python/sqlalchemy?track=full) · Python · Extension · Lesson · Tested

Add another customer named ada with an order of 20. Grouping by Customer.name produces a combined 200. The customer ID is the stable identifier. CodeAtlas already teaches the same principle in SQL.

**Suggested Chinese edit**

按客户汇总时同时选出 Customer.id 和 Customer.name，使用 .group_by(Customer.id, Customer.name)，并在结果中保留编号。

**Acceptance check**

I reran the query with the ID and name. The two ada totals were 180 and 20. Bob remained at 85.5. Use this same-name test in both tracks.

[web.ts L323-352](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/lessons/web.ts#L323-L352) · [SQLAlchemy grouping](https://docs.sqlalchemy.org/en/20/tutorial/data_select.html#aggregate-functions-with-group-by-having) · [SQL cross-check](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/lessons/join.ts#L459)

### F15 · P2 · Four missing-value policies yield three distinct means

[pandas 数据清洗：缺失值、类型、重复与文本](https://oven47666.github.io/codeatlas/#/learn/python/pandas-cleaning) · Python · Core · Lesson · Tested

For scores [80, missing, 60, 90], the text says that all four averages differ. Dropping the missing row and merely flagging it both give 76.67 because mean() skips missing values by default. Filling with zero gives 57.50 and filling with the median gives 77.50.

**Suggested Chinese edit**

删除缺失行和保留并标记时，默认均值都是 76.67，但保留的总行数分别是 3 和 4。填零后均值为 57.50，填中位数后为 77.50。

**Acceptance check**

Print total rows, nonmissing scores and the mean for each policy. Ask learners which denominator answers the business question.

[py-pandas-cleaning.md L181-201](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/articles/py-pandas-cleaning.md#L181-L201) · [pandas mean](https://pandas.pydata.org/docs/reference/api/pandas.Series.mean.html)

### F16 · P2 · The first HTTP rule contradicts the later reference

[requests：调用 HTTP 接口](https://oven47666.github.io/codeatlas/#/learn/python/requests-api) · Python · Core · Lesson · Tested

The opening instruction says any response outside 2xx raises. With a local requests.Response object, 302 passed raise_for_status(), while 404 and 500 raised HTTPError. The later section is correct.

**Suggested Chinese edit**

raise_for_status() 在 4xx 和 5xx 时抛出 HTTPError。若业务只接受 2xx，再显式检查 200 <= resp.status_code < 300。

**Acceptance check**

Exercise 200, 302, 404 and 500 with stored responses. Explain that the status check alone cannot establish that the body contains valid JSON.

[py-requests-api.md L51-94](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/articles/py-requests-api.md#L51-L94) · [Requests source](https://requests.readthedocs.io/en/latest/_modules/requests/models/#Response.raise_for_status)

### F17 · P2 · A malformed city response stops the remaining forecasts

[多城市天气日报](https://oven47666.github.io/codeatlas/#/projects/py-case-weather-report) · Python · Core · Project · Tested

The per-city loop catches Requests exceptions. Missing daily data or unequal arrays can raise KeyError or ValueError outside that handler. With a null probability the formatter prints None%. These failures are distinguishable from a network timeout.

**Suggested Chinese edit**

逐个城市校验 daily 字段、数组长度和温度值。格式异常时记录该城市并继续，降水概率缺失时显示“暂无数据”。

**Acceptance check**

Use three stored responses. Give the middle city a missing field or unequal array lengths. The first and last cities should still render, with exactly one failure reported. No live weather API was called.

[cases.ts L891-901](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/cases.ts#L891-L901) · [cases.ts L943-975](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/cases.ts#L943-L975) · [Requests source](https://requests.readthedocs.io/en/latest/_modules/requests/models/#Response.raise_for_status)

### F18 · P2 · The retry delay repeats across clients and exceeds the cap

[大模型 API 调用：超时、指数退避重试与 Token 预算控制](https://oven47666.github.io/codeatlas/#/learn/python/llm-api-resilience?track=full) · Python · Extension · Lesson · Tested + docs

Two runs produced identical delays of 0.53, 0.82, 1.93, 3.64 and 9.24 seconds. Recreating the generator with the same seed synchronizes retries. Multiplying after capping overshoots 8 seconds. The example builds a payload. It never sends the request or runs the promised retry loop. HTTPX already has an inactivity timeout by default.

**Suggested Chinese edit**

生产示例采用 random.uniform(0, min(cap, base * 2**attempt))，固定种子仅用于测试。把请求参数示例与完整重试循环分开，明确超时、重试次数和停止条件。

**Acceptance check**

Test a fake 429 followed by success and a nonretryable 400. Check the number of calls and the bound 0 ≤ delay ≤ 8. A character limit is only a rough proxy for token usage.

[ai-engineering.ts L28-82](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/lessons/ai-engineering.ts#L28-L82) · [HTTPX timeouts](https://www.python-httpx.org/advanced/timeouts/) · [Python random seeds](https://docs.python.org/3/library/random.html)

### F19 · P2 · The schema accepts the type drift the lesson says it catches

[Pydantic 结构化输出校验与幻觉拦截](https://oven47666.github.io/codeatlas/#/learn/python/llm-structured-output?track=full) · Python · Extension · Lesson · Tested

The model accepted urgency as the string "4", coerced it to an integer and ignored an extra key named new. A valid category can still be factually wrong for the source ticket.

**Suggested Chinese edit**

需要拒绝类型漂移和额外字段时，在模型中设置 model_config = ConfigDict(strict=True, extra="forbid")。结构合法后仍要核对工单事实。

**Acceptance check**

The strict version reported two validation errors for the same input. Add a separate in-range but incorrect category and send unsupported classifications for review.

[ai-engineering.ts L207-210](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/lessons/ai-engineering.ts#L207-L210) · [ai-engineering.ts L251-266](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/lessons/ai-engineering.ts#L251-L266) · [Pydantic strict mode](https://docs.pydantic.dev/latest/concepts/strict_mode/) · [Pydantic models](https://docs.pydantic.dev/latest/concepts/models/)

### F20 · P2 · The corrected vector query still uses the wrong dimensions

[pgvector 向量检索与结构化混合过滤](https://oven47666.github.io/codeatlas/#/learn/sql/pgvector-hybrid?track=full) · SQL · Extension · Lesson · Source + docs

The main table declares vector(1536), but the challenge’s corrected literal contains three values. For a matching row, pgvector checks the dimensions and rejects the comparison. The corrected index creation is also commented out.

**Suggested Chinese edit**

教学样例可另建 vector(3) 表并插入三维数据。实际检索要传入同一模型生成的 1536 维向量。提供可执行的余弦索引定义，并保留已发布状态过滤。

**Acceptance check**

Use a nonempty fixture with at least two tenants and a draft. Verify matching dimensionality, ascending cosine distance and tenant and publication filters. No pgvector server was run.

[modern-sql.ts L319-329](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/lessons/modern-sql.ts#L319-L329) · [modern-sql.ts L379-396](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/lessons/modern-sql.ts#L379-L396) · [pgvector dimension check](https://raw.githubusercontent.com/pgvector/pgvector/master/src/vector.c)

### F21 · P2 · A transaction does not always read one fixed snapshot

[UPDATE 与 DELETE：安全地修改数据](https://oven47666.github.io/codeatlas/#/learn/sql/update-delete) · SQL · Core · Lesson · Source + docs

The deep dive generalizes a start-of-transaction snapshot to every transaction. PostgreSQL’s default Read Committed takes a new snapshot for each command. A preview and an update can target different records even when counts agree.

**Suggested Chinese edit**

可见性取决于隔离级别。PostgreSQL 默认的读已提交按语句取快照。重要修改用主键和预期旧值限定，并核对实际变更的记录。

**Acceptance check**

In a two-session lab, commit a change between two reads in session A and compare Read Committed with Repeatable Read. This is a proposed PostgreSQL exercise.

[sql-update-delete.md L44-49](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/articles/sql-update-delete.md#L44-L49) · [sql-update-delete.md L162](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/articles/sql-update-delete.md#L162) · [PostgreSQL isolation](https://www.postgresql.org/docs/current/transaction-iso.html#XACT-READ-COMMITTED)

### F22 · P3 · The strings introduction confuses two return types and two digit rules

[字符串：切片、常用方法与格式化输出](https://oven47666.github.io/codeatlas/#/learn/python/strings) · Python · Core · Lesson · Tested + docs

The introductory definition groups split() with methods returning a string. It returns a list. The text also limits isdigit() to ASCII 0–9. Both ² and １２ passed the project’s digit test.

**Suggested Chinese edit**

strip() 和 replace() 返回字符串，split() 返回字符串列表。isdigit() 也接受部分非 ASCII 数字。若编号后缀只允许 0 到 9，使用 tail.isascii() and tail.isdecimal()。

**Acceptance check**

Compare A12, A², A１２ and A under the stated identifier rule. Show the type of "a,b".split(",") before asking learners to loop over it.

[basics.ts L244](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/lessons/basics.ts#L244) · [py-strings.md L254-272](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/articles/py-strings.md#L254-L272) · [py-strings.md L366](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/articles/py-strings.md#L366) · [Ticket project](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/cases.ts#L586) · [Python isdigit](https://docs.python.org/3/library/stdtypes.html#str.isdigit) · [Python split](https://docs.python.org/3/library/stdtypes.html#str.split)

### F23 · P3 · The slicing rule skips nested objects

[列表与元组](https://oven47666.github.io/codeatlas/#/learn/python/list-tuple) · Python · Core · Lesson · Tested

The independent outer list in the example is correct. With a = [[1]] and b = a[:], calling b[0].append(2) also changes a to [[1, 2]]. The linked advanced explanation is pending.

**Suggested Chinese edit**

列表切片会新建外层列表，内部对象仍可能共享。替换 b[0] 只改外层，调用 b[0].append(2) 可能同时影响原列表。

**Acceptance check**

Add a side-by-side trace of replacing a nested object and mutating that object. Include it before the exercise on function defaults.

[py-list-tuple.md L201-214](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/articles/py-list-tuple.md#L201-L214) · [Python copy](https://docs.python.org/3/library/copy.html)

### F24 · P3 · SQLite makes an exception to the primary-key rule

[表、主键与外键](https://oven47666.github.io/codeatlas/#/learn/sql/relational-model) · SQL · Core · Lesson · Tested

An ordinary SQLite table declared with k TEXT PRIMARY KEY accepted two NULL values. The logical modeling advice remains sound. The on-screen SQLite constraint table overpromises enforcement.

**Suggested Chinese edit**

普通 SQLite 表的文本或复合主键列应显式声明 NOT NULL。INTEGER PRIMARY KEY、STRICT 表和 WITHOUT ROWID 表有不同规则。

**Acceptance check**

Test two NULL inserts before and after adding NOT NULL. Show separately how inserting NULL into an INTEGER PRIMARY KEY can generate an ID.

[sql-relational-model.md L35](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/articles/sql-relational-model.md#L35) · [sql-create-table.md L52](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/articles/sql-create-table.md#L52) · [SQLite primary keys](https://www.sqlite.org/lang_createtable.html#the_primary_key)

### F25 · P3 · The leftmost-prefix rule is presented as an absolute

[B+Tree 索引：原理、联合索引与覆盖索引](https://oven47666.github.io/codeatlas/#/learn/sql/btree-index?track=full) · SQL · Extension · Lesson · Tested

With 2,000 rows, two distinct customer IDs and a composite index on customer ID and date, a date-only filter switched from SCAN to SEARCH using ANY(customer_id) after ANALYZE in SQLite. The course’s small example is valid for its data.

**Suggested Chinese edit**

优先让过滤条件匹配联合索引的最左前缀。首列重复度高且统计信息充分时，优化器也可能使用跳跃扫描。用执行计划验证。

**Acceptance check**

Show plans before and after collecting statistics. Ask which data distribution made the second plan attractive. Do not require a specific plan on every engine version.

[internals.ts L328-389](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/lessons/internals.ts#L328-L389) · [SQLite skip-scan](https://www.sqlite.org/optoverview.html#the_skip_scan_optimization)

### F26 · P3 · The lockfile exercise promises byte-for-byte equality

[用 uv 管理 Python 版本与虚拟环境](https://oven47666.github.io/codeatlas/#/learn/python/uv-venv) · Python · Core · Lesson · Source + docs

The fixed answer runs uv sync --frozen followed by a normal uv run. Frozen skips lockfile freshness checks. The later run can update the lock. Platforms and interpreter builds can also differ.

**Suggested Chinese edit**

需要锁文件过期时立即失败的部署流程，可使用 uv sync --locked 和 uv run --locked python main.py。锁文件约束依赖解析结果，平台和解释器也要记录。

**Acceptance check**

In a disposable project, change a dependency so the existing lock cannot satisfy it. A locked run should fail without updating the lock. This recommendation follows the uv documentation.

[py-uv-venv.md L64](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/articles/py-uv-venv.md#L64) · [setup.ts L247-253](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/lessons/setup.ts#L247-L253) · [uv lock and sync](https://docs.astral.sh/uv/concepts/projects/sync/#automatic-lock-and-sync)

### F27 · P3 · Zero daily sales can change who makes the restock list

[便利店补货清单：筛选、分级与排序](https://oven47666.github.io/codeatlas/#/projects/sql-case-restock-list) · SQL · Core · Project · Tested

I added an on-sale snack with stock 1, safety stock 10 and daily sales 0. The SQLite quotient was NULL. The new item ranked fourth and displaced ID 11. The problem does not specify how a product with no sales should rank.

**Suggested Chinese edit**

先约定零销量的处理方式。可用 NULLIF(daily_sales, 0) 避免除零，同一紧急程度下把天数未知的商品放末尾，最后按 id 稳定排序。

**Acceptance check**

Include a zero-sales product and two tied products. State whether the zero-sales item belongs in the top five or in a separate review queue.

[cases.ts L282-290](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/cases.ts#L282-L290) · [cases.ts L320-340](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/cases.ts#L320-L340) · [SQLite ordering](https://www.sqlite.org/lang_select.html#orderby)

## Recommended teaching sequence

### Repair examples with misleading success states

Start with F01–F06. Change the transaction demonstration first, then the update template and foreign keys. Add one counterexample to each affected project. Treat totals, identities, date coverage and input ranges as part of the answer key.

[Transaction template](https://oven47666.github.io/codeatlas/#/cheatsheets?subject=sql&track=full#cs-sql-cs-transaction) · [Workbook project](https://oven47666.github.io/codeatlas/#/projects/py-case-multi-sheet-cleaning?track=full)

### Close the first prerequisite gaps

Python stage 2 asks for order["status"] before the stage 3 dictionary lesson. Introduce one order, its keys and a lookup in the starter. In the full route HTTPX at stage 7 explicitly requires asyncio at stage 9. Move the asynchronous exercise after generators and asyncio. The SQL library project already has a small DDL example in stage 1. Add a partially filled loans table, then revisit it without scaffolding in stage 5.

[Stage 2 orders](https://oven47666.github.io/codeatlas/#/projects/py-case-order-summary) · [Dictionaries](https://oven47666.github.io/codeatlas/#/learn/python/dict-set) · [HTTPX](https://oven47666.github.io/codeatlas/#/learn/python/httpx?track=full) · [asyncio](https://oven47666.github.io/codeatlas/#/learn/python/asyncio?track=full) · [Library project](https://oven47666.github.io/codeatlas/#/projects/sql-case-library-schema)

### Write the next Python articles in dependency order

Start with mutability and shallow copying, then file-based configuration and secrets after dependency management. Prioritize merge validation and Excel reporting for the first full data project. Teach typing before Pydantic and SQLAlchemy. Give the API project a repeatable fixture and a separate exercise on persistence after restart.

[Mutability](https://oven47666.github.io/codeatlas/#/learn/python/mutability-copy?track=full) · [Dependencies](https://oven47666.github.io/codeatlas/#/learn/python/dependency-management?track=full) · [Configuration](https://oven47666.github.io/codeatlas/#/learn/python/env-secrets?track=full) · [Merge](https://oven47666.github.io/codeatlas/#/learn/python/pandas-merge-pivot?track=full) · [Excel](https://oven47666.github.io/codeatlas/#/learn/python/openpyxl-excel?track=full) · [Types](https://oven47666.github.io/codeatlas/#/learn/python/typing?track=full)

### Build the SQL path from checks to analysis

Publish transactions and join fanout first. They directly support the core update and join lessons. Follow with subqueries → CTEs → window functions → ranking and month-over-month comparisons. Use the same orders across all steps. Include a missing month, a tie and a customer without orders. Then show EXPLAIN before and after adding an index.

[Transactions](https://oven47666.github.io/codeatlas/#/learn/sql/transactions-acid?track=full) · [Join duplication](https://oven47666.github.io/codeatlas/#/learn/sql/join-fanout?track=full) · [Subqueries](https://oven47666.github.io/codeatlas/#/learn/sql/subqueries?track=full) · [CTEs](https://oven47666.github.io/codeatlas/#/learn/sql/cte?track=full) · [Windows](https://oven47666.github.io/codeatlas/#/learn/sql/window-functions?track=full) · [EXPLAIN](https://oven47666.github.io/codeatlas/#/learn/sql/explain?track=full)

### Make independent practice measurable

Add one cross-course task. Load the shop fixture in SQLite, calculate paid revenue by month, redo it in pandas and compare results by month. The eight paid rows should yield October 1,216, November 1,555 and December 317, totaling 3,088. Ask why December through the 8th cannot fairly represent a full month. Require the learner to find a deliberately duplicated order and reconcile again.

[SQL and pandas](https://oven47666.github.io/codeatlas/#/learn/sql/pandas-sql?track=full) · [Monthly comparison](https://oven47666.github.io/codeatlas/#/learn/sql/window-lag-lead?track=full) · [Shop fixture](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/datasets.ts#L28)

### Give every lesson an exit test

Retain the existing checklists. Add a short task with changed input, a machine-checkable result and one explanation question. Example for the Excel project in Chinese — 将 E001 的商品编码改成 X-99，保留原价。程序应指出 E001 并停止导出。解释为什么单价不缺失仍会漏算品类金额。

[Excel project](https://oven47666.github.io/codeatlas/#/projects/py-case-multi-sheet-cleaning?track=full) · [Core sales cleanup](https://oven47666.github.io/codeatlas/#/projects/py-case-store-sales-cleanup)

## Evidence and scope

### Snapshot

I compared all 34 published Markdown articles against their public GitHub Pages assets after removing the JavaScript string wrapper and normalizing line endings. All matched. I also found every lesson ID, slug, title and key takeaway from the reviewed revision in the two live subject bundles. Files and data were reviewed locally. The review used the deployed course as a read-only reference.

[Revision f7a14a0](https://github.com/oven47666/codeatlas/commit/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9) · [Track rules](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/src/core/tracks.ts#L13-L34) · [Live course](https://oven47666.github.io/codeatlas/#/)

### SQL execution

I ran the project’s sandbox execution and dataset-selection functions with its locked sql.js 1.17.0 package, SQLite 3.54.1, using fresh in-memory databases. The 65 core SQL variants comprise 52 successful runs, 3 expected errors with matching messages and 10 other-dialect examples excluded from SQLite. The 38 successful variants with table presets matched row values after numeric normalization. All eight SQL project solutions ran. Seven matched full result rows and one displayed only the query-plan detail column.

[Sandbox](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/src/adapters/runner/sql-sandbox-core.ts#L60-L120) · [Core test contract](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/src/adapters/__tests__/sql-mvp-variants.test.ts)

### SQL compatibility

Of 107 extension SQL variants without explicit sqlRun metadata, 75 executed and 32 raised a SQLite error. Of 48 SQL cheat-sheet variants tested the same way, 22 executed and 26 raised an error. These are compatibility observations. The error counts include intentional mistakes, dialect-specific syntax, incomplete fragments and missing fixtures. Add engine, dataset and expected outcome to each variant before treating these counts as a quality score.

[Setup logic](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/src/adapters/runner/sqljs-code-runner.ts#L74-L161) · [Validation scope](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/scripts/validate/content-validation.ts#L611-L618)

### Python execution

I ran 114 lesson variants with preset output in isolated working directories, including all 55 such variants in the Python core. Across both subjects, 102 matched expected text after trimming, 6 raised intended errors, 4 printed equivalent DataFrame tables and 2 varied by environment or traceback format. I checked the environment exercise again in a temporary virtual environment. Python 3.12.14, pandas 3.0.1, SQLAlchemy 2.0.59, FastAPI 0.168.1 and Pydantic 2.14.4 were used.

[Python content](https://github.com/oven47666/codeatlas/tree/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python)

### Project tests and limits

I ran nine Python project solutions locally, checked the dashboard’s calculation separately and exercised weather formatting with stored responses. I used FastAPI TestClient in process. The setup exercise ran in a Python virtual environment without installing uv itself. Additional SQLite edge cases used Python’s SQLite 3.53.1. I did not run MySQL, PostgreSQL or pgvector, launch Streamlit, call external APIs, verify every video or execute every inline article fragment. Findings marked Source + docs rely on source comparison and the linked reference.

[Python projects](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/python/cases.ts) · [SQL projects](https://github.com/oven47666/codeatlas/blob/f7a14a0e80cc9079d96f193ac767802b8d2cd8d9/content/sql/cases.ts)
