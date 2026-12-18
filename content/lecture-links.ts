import type { ILesson, IResourceLink } from '@/types';

// Use official lecture pages (video, notes and transcript). Keep unconfirmed search
// results separate from links that can actually be opened.
const python = ['Functions, Variables', 'Conditionals', 'Loops', 'Exceptions', 'Libraries',
  'Unit Tests', 'File I/O', 'Regular Expressions', 'Object-Oriented Programming', 'Et Cetera'];
const sql = ['Querying', 'Relating', 'Designing', 'Writing', 'Viewing', 'Optimizing', 'Scaling'];
const ms = {
  env: ['Virtual Environments', 'intro-to-python-development/python-for-beginners-34-of-44-virtual-environments'],
  strings: ['String Concepts', 'intro-to-python-development/python-for-beginners-9-of-44-string-concepts'],
  data: ['Introducing DataFrame', 'even-more-python-for-beginners-data-tools/introducing-dataframe--even-more-python-for-beginners-data-tools-7-of-31'],
  cleaning: ['How to Analyze and Clean a Dataset', 'machine-learning-for-beginners/how-to-analyze-and-clean-a-dataset-machine-learning-for-beginners'],
} as const;

type Lecture = number | keyof typeof ms;
const links: Record<string, [Lecture, string]> = {
  'py-uv-venv': ['env', '先理解为什么每个项目要隔离依赖，再按本课用 uv 创建环境。'],
  'py-first-script': [0, '跟写 hello.py，观察 print 和 input 如何工作。'],
  'py-variables-types': [0, '留意 int 和 float 如何改变输入值的类型。'],
  'py-strings': ['strings', '先看字符串的基本操作。要找 split 和 join 的时间点，请看正文中 join 小节。'],
  'py-control-flow': [1, '重点看 if、elif 和 else，试着预测每个分支。'],
  'py-list-tuple': [2, '跟着 for 遍历 list，再回到正文比较元组。'],
  'py-dict-set': [2, '观察 dict 的键和值，再试着自己排除重复项。'],
  'py-comprehensions': [9, '找 List Comprehensions，对照普通循环写法。'],
  'py-functions': [0, '重点比较 print 与 return。'],
  'py-function-params': [0, '对照参数定义和调用，观察默认值什么时候生效。'],
  'py-exceptions': [3, '跟着 ValueError 示例把输入检查放进 try 块。'],
  'py-minimal-verification': [5, '从 assert 开始，试着让同一个测试先失败再通过。'],
  'py-modules-imports': [4, '比较 import 和 from，找出正在调用的函数来自哪里。'],
  'py-pathlib-files': [6, '重点看 with 和 open。路径对象的写法见本课。'],
  'py-csv-json': [6, '重点看 csv.DictReader，再比较 JSON 的层级结构。'],
  'py-classes-objects': [8, '观察 __init__ 如何给不同实例设置属性。'],
  'py-dataclasses': [8, '先看普通类的构造方法，再对照正文理解 dataclass 省掉了哪些代码。'],
  'py-requests-api': [4, '跳到 APIs 和 requests 部分，观察 JSON 如何转成 Python 对象。'],
  'py-pandas-basics': ['data', '观察 DataFrame 的行、列和索引。'],
  'py-pandas-cleaning': ['cleaning', '先检查数据质量，再决定如何处理缺失和异常数据。'],
  'sql-practice-env': [0, '跟着 SQLite 示例执行第一条 SELECT。'],
  'sql-relational-model': [1, '先看实体关系图，再看主键与外键。'],
  'sql-select-basics': [0, '比较 SELECT、排序和 LIMIT 的结果。'],
  'sql-where-operators': [0, '配合 WHERE、NULL、LIKE 的例子逐步加条件。'],
  'sql-builtin-functions': [0, '从 ROUND 入手，观察函数对一列值的影响。'],
  'sql-case-when': [0, '预备知识：先看条件如何组合，再用本课 CASE 把条件变成分类。'],
  'sql-data-types': [2, '找 Storage Classes 和 Type Affinities，了解 SQLite 的类型规则。'],
  'sql-create-table': [2, '区分列约束、表约束与外键。'],
  'sql-aggregate-functions': [0, '重点看聚合函数和 DISTINCT，尝试数出不同值。'],
  'sql-group-by': [1, '找 Groups 部分，比较 GROUP BY 与 HAVING。'],
  'sql-inner-join': [1, '找 Joins，观察未匹配行在内连接中去了哪里。'],
  'sql-left-join': [1, '找 Outer Joins，观察左表中没有匹配项的行。'],
  'sql-insert': [3, '重点看 INSERT INTO 和导入 CSV 的列顺序。'],
  'sql-update-delete': [3, '比较 DELETE、UPDATE 与软删除，先用 SELECT 检查目标行。'],
};

export function withLectures(lessons: ILesson[], originals: IResourceLink[]) {
  const library = new Map<string, IResourceLink>();
  const updated = lessons.map(lesson => {
    const pair = links[lesson.id];
    if (!pair) return lesson;
    const [key, focus] = pair;
    const subject = lesson.subjectId;
    const id = 'res-' + subject + '-lecture-' + key;
    const harvard = typeof key === 'number';
    const title = harvard
      ? `CS50${subject === 'python' ? 'P' : ' SQL'} · Week ${key} · ${(subject === 'python' ? python : sql)[key]}`
      : ms[key][0];
    library.set(id, {
      id, title, subjectIds: [subject], language: 'en', type: 'video', platform: 'website',
      author: harvard ? 'Harvard CS50' : 'Microsoft Learn',
      url: harvard ? `https://cs50.harvard.edu/${subject}/weeks/${key}/` : 'https://learn.microsoft.com/en-us/shows/' + ms[key][1],
      reason: harvard ? '官方课程页，含本讲视频与配套资料。打开 Lecture，按主题选择片段。' : '微软官方视频课，配合本课示例跟练。',
      status: 'verified', tags: ['视频课', subject === 'python' ? 'Python' : 'SQL'],
      verification: { method: 'official_site', checkedAt: '2026-12-18', note: '已核对官方课次页面与主题。' },
    });
    return { ...lesson, videos: [{ resourceId: id, focus }, ...lesson.videos] };
  });
  return { lessons: updated, resources: [...library.values(), ...originals] };
}
