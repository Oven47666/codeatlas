import type { IRunRequest, IRunResult, IResultTable } from '@/types';

interface Example {
  input: string;
  expected: string | IResultTable['rows'];
}
export interface Challenge {
  title: string;
  goal: string;
  hint: string;
  starter: string;
  solution: string;
  examples: [Example, Example];
}
const customers = 'CREATE TABLE customers(id INTEGER PRIMARY KEY, name TEXT);\n' +
  'CREATE TABLE orders(id INTEGER PRIMARY KEY, customer_id INTEGER, paid INTEGER);\n';
const shop = customers + "INSERT INTO customers VALUES(1,'A'),(2,'B');\nINSERT INTO orders VALUES(10,1,1),(11,1,0);";
const second = customers + "INSERT INTO customers VALUES(3,'C'),(4,'D');\nINSERT INTO orders VALUES(12,4,0);";
const from = 'FROM customers c\nLEFT JOIN orders o ON c.id = o.customer_id';
const count = 'SELECT c.name, COUNT(o.id)\n' + from;
const group = '\nGROUP BY c.id, c.name ORDER BY c.id;';

export const challenges: Record<string, Challenge[]> = {
  'py-strings': [
    {
      title: '修错', goal: '把 cities 里的城市用英文逗号和一个空格连接。只修改下方代码，变量已提供。',
      hint: '列表没有 join 方法。想一想，逗号和空格应该放在点号的哪一边？',
      starter: 'print(cities.join(", "))', solution: 'print(", ".join(cities))',
      examples: [
        { input: 'cities = ["上海", "北京", "深圳"]', expected: '上海, 北京, 深圳' },
        { input: 'cities = ["成都", "贵阳"]', expected: '成都, 贵阳' },
      ],
    },
    {
      title: '独立写', goal: '使用已经给出的 names，打印以 | 分隔的名单。两侧都不加空格。',
      hint: '只剩一个名字时，不应出现分隔符。',
      starter: '', solution: 'print("|".join(names))',
      examples: [
        { input: 'names = ["Owen", "Bob", "Jack"]', expected: 'Owen|Bob|Jack' },
        { input: 'names = ["Alice"]', expected: 'Alice' },
      ],
    },
    {
      title: '换场景', goal: '报名表里只有一整行文本 text。忽略两端和中间多余的空白，打印以 | 分隔的姓名。',
      hint: '先调用不带参数的 split() 处理连续空白，再连接每个单词。',
      starter: '', solution: 'words = text.split()\nprint("|".join(words))',
      examples: [
        { input: 'text = "  Owen    Bob   Jack  "', expected: 'Owen|Bob|Jack' },
        { input: 'text = "Ann\\tLi   Amy "', expected: 'Ann|Li|Amy' },
      ],
    },
  ],
  'sql-left-join': [
    {
      title: '修错', goal: '列出客户姓名和订单编号，保留没有订单的客户。按客户编号、订单编号升序。',
      hint: 'INNER JOIN 会丢掉没有匹配订单的客户。',
      starter: 'SELECT c.name, o.id\n' + from.replace('LEFT', 'INNER') + '\nORDER BY c.id, o.id;',
      solution: 'SELECT c.name, o.id\n' + from + '\nORDER BY c.id, o.id;',
      examples: [
        { input: shop, expected: [['A', 10], ['A', 11], ['B', null]] },
        { input: second, expected: [['C', null], ['D', 12]] },
      ],
    },
    {
      title: '独立写', goal: '返回每位客户的姓名和订单数，包括 0 单客户。按客户编号升序。',
      hint: '只统计右表中非空的订单编号。COUNT(*) 会把补出的行也算进去。',
      starter: '', solution: count + group,
      examples: [
        { input: shop, expected: [['A', 2], ['B', 0]] },
        { input: second, expected: [['C', 0], ['D', 1]] },
      ],
    },
    {
      title: '换场景', goal: '只数已付款的订单（paid = 1），仍返回所有客户的姓名与计数，按客户编号升序。',
      hint: '把 paid = 1 写进 ON 条件。放在 WHERE 里会过滤掉需要保留的客户。',
      starter: count + '\nWHERE o.paid = 1' + group, solution: count + ' AND o.paid = 1' + group,
      examples: [
        { input: shop, expected: [['A', 1], ['B', 0]] },
        { input: second, expected: [['C', 0], ['D', 0]] },
      ],
    },
  ],
};

export function requestFor(example: Example, code: string): IRunRequest {
  return typeof example.expected === 'string'
    ? { language: 'python', code: example.input + '\n' + code }
    : { language: 'sql', code, sqlRun: { mode: 'runnable', dataset: 'empty', setup: example.input } };
}

export function matchesExample(result: IRunResult, example: Example) {
  if (result.simulated || result.status !== 'success') return false;
  return typeof example.expected === 'string'
    ? result.stdout.replace(/\r?\n$/, '') === example.expected
    : JSON.stringify(result.table?.rows) === JSON.stringify(example.expected);
}
