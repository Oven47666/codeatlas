import { code, type ILesson } from '@/types';

export const networkLessons: ILesson[] = [
  {
    id: 'py-requests-api',
    slug: 'requests-api',
    subjectId: 'python',
    moduleId: 'py-mod-network',
    order: 1,
    title: 'requests：调用 HTTP 接口',
    summary: '用 requests 发送 GET / POST 请求，传递查询参数、请求头与 JSON 请求体，检查状态码并解析 JSON 响应。',
    keyTakeaway:
      '每个请求都要设置 timeout，并在解析响应前调用 raise_for_status()；查询参数交给 params、请求体交给 json，不要手动拼接 URL 或序列化字符串。',
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '调用接口就像去银行柜台办业务：把填好的业务单（方法、地址和参数）递进窗口，柜员办好后递出回执（状态码）和结果。超时就是约定好“等十分钟还没办好就先离开”，而不是在柜台前无限期地等下去。',
      definition: 'requests 用 get、post 发送 HTTP 请求：查询参数交给 params，JSON 请求体交给 json，每个请求都要设置 timeout；收到响应后先调用 raise_for_status() 检查状态码，再用 json() 解析响应体。requests 的所有异常都继承自 requests.RequestException。',
    },
    keyTerms: ['py-term-http-request', 'py-term-status-code', 'py-term-timeout', 'py-term-json'],
    depthGuide: [
      { topic: 'GET 带 params、POST 带 json 的写法', depth: 'master' },
      { topic: '每个请求都设置 timeout，并调用 raise_for_status()', depth: 'master' },
      { topic: '4xx 与 5xx 状态码分别意味着什么', depth: 'master' },
      { topic: 'Session 复用连接，以及 GET 与 POST 在重试上的区别', depth: 'understand' },
      { topic: '各接口的认证方式、分页参数与限流规则', depth: 'lookup', note: '以对应接口的官方文档为准' },
      {
        topic: '根据接口文档写出完整的调用代码',
        depth: 'delegate',
        note: '让 AI 写完后，逐个检查 timeout、raise_for_status 与异常处理是否齐全，并确认没有把密钥写进代码',
      },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-exceptions', relation: '用 try / except 处理超时与错误状态码' },
        { lessonId: 'py-csv-json', relation: '响应体是 JSON，解析后得到字典和列表' },
        { lessonId: 'py-function-params', relation: 'params、json、timeout 都以关键字参数传入' },
      ],
      usedIn: [
        { scenario: '阶段综合实战：批量查询多个城市的天气预报', caseId: 'py-case-weather-report' },
        { scenario: '令牌从环境变量读取，不写进代码', lessonId: 'py-env-secrets' },
        { scenario: '调用大模型接口时的超时、重试与限流', lessonId: 'py-llm-api-resilience' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 45,
    priority: 'core',
    stability: 'evolving',
    lastVerifiedAt: '2026-12',
    tags: ['requests', 'HTTP', 'API', 'JSON', 'timeout'],
    prerequisites: ['py-exceptions', 'py-csv-json'],
    contentStatus: 'published',
    contentPath: 'python/articles/py-requests-api.md',
    codeSnippets: [
      {
        id: 'py-requests-get',
        title: '带参数与超时的 GET 请求',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '手拼 URL、不检查状态',
            kind: 'bad',
            language: 'python',
            code: code`
              import requests

              keyword = "机械键盘 & 静音"
              resp = requests.get("https://api.example.com/products?q=" + keyword)
              data = resp.json()
              print(data["items"])
            `,
            explanation:
              '关键字里的空格与 & 没有编码，服务器收到的参数被截断；没有 timeout，对方不响应时程序会一直卡住；服务器返回 500 错误页时 resp.json() 会抛出难以理解的解析错误。',
          },
          {
            id: 'good',
            label: 'params + timeout + raise_for_status',
            kind: 'good',
            lineNotes: [
              {
                line: 1,
                why: '导入第三方库 requests，需要先 uv add requests。',
                ifRemoved: '第 3 行报 NameError: name \'requests\' is not defined。',
              },
              {
                line: 3,
                endLine: 4,
                why: '向接口地址发送 GET 请求，返回值是响应对象 resp。',
                ifRemoved: '剩下的参数行成了不完整的代码，运行前就报 SyntaxError。',
              },
              {
                line: 5,
                why: 'params 负责把查询参数编码后拼到 URL 上：空格、& 和中文都会被正确转义。',
                ifRemoved: '请求不再带查询参数，服务器按默认条件返回数据，搜索词失效。',
              },
              {
                line: 6,
                why: '请求头告诉服务器希望返回 JSON 格式的数据。',
                ifRemoved: '大多数接口照常返回 JSON；少数根据请求头决定返回格式的接口，可能改为返回网页或其他格式。',
              },
              { line: 7, why: '连接和读取各最多等待 10 秒。', ifRemoved: '服务器不响应时，程序会一直卡在这一行，既不报错也不结束。' },
              {
                line: 9,
                why: '状态码为 4xx 或 5xx 时立即抛出 HTTPError。',
                ifRemoved: '服务器返回错误页面时，问题要拖到第 10 行解析 JSON 时才暴露，报出一个难以理解的解析错误。',
              },
              {
                line: 10,
                why: '把响应体解析成 Python 字典。',
                ifRemoved: '第 12 行报 NameError: name \'data\' is not defined。',
              },
              { line: 11, why: '打印实际请求的完整 URL，可以看到编码后的查询参数。', ifRemoved: '少了一行输出，看不到参数是如何编码的。' },
              { line: 12, why: '打印返回的商品数量。', ifRemoved: '少了最后一行输出。' },
            ],
            language: 'python',
            code: code`
              import requests

              resp = requests.get(
                  "https://api.example.com/products",
                  params={"q": "机械键盘 & 静音", "page": 1},
                  headers={"Accept": "application/json"},
                  timeout=10,
              )
              resp.raise_for_status()      # 4xx / 5xx 状态码直接抛出 HTTPError
              data = resp.json()
              print(resp.url)
              print(len(data["items"]))
            `,
            highlightLines: [5, 7, 9],
            explanation:
              'params 会自动做 URL 编码；timeout=10 表示连接和读取各最多等待 10 秒；raise_for_status 让错误状态码尽早暴露，而不是等到解析 JSON 时才出问题。',
          },
        ],
        tags: ['GET', 'params', 'timeout'],
      },
      {
        id: 'py-requests-session',
        title: '用 Session 复用连接并统一处理错误',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'api_client.py',
            kind: 'neutral',
            language: 'python',
            filename: 'api_client.py',
            code: code`
              import requests

              session = requests.Session()
              session.headers.update({"Authorization": "Bearer <从环境变量读取的令牌>"})

              def create_order(payload):
                  try:
                      resp = session.post("https://api.example.com/orders", json=payload, timeout=(3, 10))
                      resp.raise_for_status()
                  except requests.Timeout:
                      raise RuntimeError("下单接口超时，请稍后重试") from None
                  except requests.HTTPError as error:
                      raise RuntimeError(f"下单失败：{error.response.status_code} {error.response.text[:200]}") from error
                  return resp.json()["order_id"]

              print(create_order({"sku": "K-01", "quantity": 2}))
            `,
            explanation:
              'Session 在多次请求之间复用 TCP 连接与公共请求头；json=payload 会序列化请求体并设置 Content-Type；timeout=(3, 10) 分别是连接超时与读取超时。',
          },
        ],
        tags: ['Session', 'POST', '错误处理'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-requests', focus: '完整观看' },
      { resourceId: 'res-py-video-heima-crawler', focus: 'requests 发送请求与解析响应章节' },
    ],
    references: [
      { resourceId: 'res-requests-docs', focus: 'Quickstart 与 Advanced Usage › Session Objects、Timeouts' },
    ],
    caseIds: ['py-case-weather-report'],
    pitfalls: [
      {
        title: '不设置 timeout',
        description: 'requests 默认没有超时时间，对方服务器不响应时脚本会无限期挂起，定时任务越积越多。',
        fix: '每个请求都显式传入 timeout，例如 timeout=10 或 timeout=(3, 10)。',
      },
      {
        title: '把令牌写死在代码里',
        description: 'Authorization 请求头里的密钥随代码一起提交到仓库，任何能看到代码的人都能调用接口。',
        fix: '从环境变量或 .env 文件读取密钥（见工程化模块的「环境变量与密钥安全」）。',
      },
    ],
    aiGuidance: {
      specPrompt: '请用 Python requests 调用 Open-Meteo 天气接口（https://api.open-meteo.com/v1/forecast），查询多个城市未来 3 天的最高气温。要求：1) 查询参数全部放进 params；2) 每个请求设置 timeout=(3, 10)；3) 解析前调用 raise_for_status()；4) 只对超时、连接错误和 429 / 5xx 最多重试 3 次，间隔 1、2 秒；5) 某个城市失败时记录原因并继续处理其他城市；6) 不使用任何密钥。',
      commonAiTraps: ['AI 生成的 requests 调用几乎都漏掉 timeout，对方不响应时程序永远卡住', 'AI 用字符串拼接 URL 参数，或者对 4xx 错误也无限重试，甚至把 API 令牌直接写在代码里'],
      reviewChecklist: [
        '每一个 requests.get / post 是否都带了 timeout',
        '解析 JSON 之前是否调用了 raise_for_status()，异常是否按需要分别处理',
        '代码和日志里是否出现了密钥；重试是否有次数上限、是否排除了 4xx',
      ],
    },
    debugChallenge: {
      title: '找出这段商品搜索代码里的三处隐患',
      language: 'python',
      buggyCode: code`
        import requests

        keyword = "机械键盘 & 静音"
        resp = requests.get("https://api.example.com/products?q=" + keyword)
        data = resp.json()
        print(len(data["items"]))
      `,
      hint: '关键字里的 & 会被服务器怎么理解？对方一直不响应会怎样？服务器返回 500 错误页时，resp.json() 会发生什么？',
      fixedCode: code`
        import requests

        resp = requests.get(
            "https://api.example.com/products",
            params={"q": "机械键盘 & 静音"},
            timeout=10,
        )
        resp.raise_for_status()
        data = resp.json()
        print(len(data["items"]))
      `,
      explanation:
        '三处隐患：1) 手动拼接 URL，关键字中的 & 被当作参数分隔符，服务器收到的搜索词被截断，空格和中文也没有编码，交给 params 才能正确编码；2) 没有 timeout，对方不响应时程序永远卡住；3) 没有检查状态码，服务器返回错误页时，问题会以一个难以理解的 JSON 解析错误的形式出现。修正后三个问题都在第一时间被处理。',
    },
    checklist: [
      { id: 'get-post', text: '能用 params 发送 GET 请求、用 json 发送 POST 请求' },
      { id: 'timeout-status', text: '每个请求都设置 timeout 并调用 raise_for_status' },
      { id: 'session', text: '能用 Session 复用连接与公共请求头' },
    ],
  },
  {
    id: 'py-httpx',
    slug: 'httpx',
    subjectId: 'python',
    moduleId: 'py-mod-advanced',
    order: 6,
    title: 'httpx：同步与异步 HTTP 客户端',
    summary: 'httpx 的同步接口与 requests 几乎一致，同时提供 AsyncClient，可以在 asyncio 中并发发送大量请求。',
    keyTakeaway:
      '需要并发调用几十上百个接口时使用 httpx.AsyncClient + asyncio.gather，并用信号量限制同时进行的请求数，避免把对方服务打垮或触发限流。',
    difficulty: 'intermediate',
    estimatedMinutes: 40,
    priority: 'ecosystem',
    tags: ['httpx', 'AsyncClient', '并发请求', 'HTTP/2'],
    prerequisites: ['py-requests-api', 'py-asyncio'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-httpx-async',
        title: '并发获取多个商品详情',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'fetch_products.py',
            kind: 'neutral',
            language: 'python',
            filename: 'fetch_products.py',
            code: code`
              import asyncio

              import httpx

              async def fetch_one(client, semaphore, product_id):
                  async with semaphore:                      # 同一时间最多 5 个请求在进行
                      resp = await client.get(f"/products/{product_id}")
                      resp.raise_for_status()
                      return resp.json()

              async def main():
                  semaphore = asyncio.Semaphore(5)
                  async with httpx.AsyncClient(base_url="https://api.example.com", timeout=10) as client:
                      tasks = [fetch_one(client, semaphore, pid) for pid in range(1, 51)]
                      products = await asyncio.gather(*tasks)
                  print(len(products))

              asyncio.run(main())
            `,
            highlightLines: [6, 15],
            explanation:
              '50 个请求共享同一个 AsyncClient 的连接池；gather 并发等待全部完成并按传入顺序返回结果；信号量把并发数限制在 5，既快又不会冲击服务端。',
          },
        ],
        tags: ['AsyncClient', 'gather', 'Semaphore'],
      },
      {
        id: 'py-httpx-sync',
        title: '同步写法与 requests 对照',
        layout: 'tabs',
        variants: [
          {
            id: 'requests',
            label: 'requests',
            kind: 'neutral',
            language: 'python',
            code: code`
              import requests

              resp = requests.get("https://api.example.com/health", timeout=5)
              print(resp.status_code)
            `,
          },
          {
            id: 'httpx',
            label: 'httpx',
            kind: 'neutral',
            language: 'python',
            code: code`
              import httpx

              resp = httpx.get("https://api.example.com/health", timeout=5)
              print(resp.status_code)

              with httpx.Client(base_url="https://api.example.com", http2=True) as client:
                  print(client.get("/health").status_code)
            `,
            explanation:
              'httpx 默认就有 5 秒超时且默认不跟随重定向（需要时传 follow_redirects=True）；http2=True 需要额外安装 httpx[http2]。',
          },
        ],
        tags: ['httpx', 'requests'],
      },
    ],
    videos: [{ resourceId: 'res-py-video-arjan-asyncio', focus: '异步并发请求的部分' }],
    references: [{ resourceId: 'res-httpx-docs', focus: 'Async Support 与 Timeouts 两节' }],
    caseIds: [],
    pitfalls: [
      {
        title: '每个请求都新建一个 AsyncClient',
        description: '在循环或协程内部 async with httpx.AsyncClient()，每次都重新建立连接，失去连接池的优势，速度甚至不如同步代码。',
        fix: '在外层创建一个 AsyncClient，传给所有协程共享，用完统一关闭。',
      },
      {
        title: '不限制并发数量',
        description: '一次性 gather 上千个请求，可能耗尽本地文件描述符，或触发对方的限流返回 429。',
        fix: '用 asyncio.Semaphore 或 httpx.Limits(max_connections=...) 控制同时进行的请求数。',
      },
    ],
    checklist: [
      { id: 'sync-api', text: '能用 httpx 写出与 requests 等价的同步请求' },
      { id: 'async-client', text: '能用 AsyncClient + gather 并发请求并限制并发数' },
    ],
  },
  {
    id: 'py-beautifulsoup',
    slug: 'beautifulsoup',
    subjectId: 'python',
    moduleId: 'py-mod-network',
    order: 3,
    title: 'BeautifulSoup：解析 HTML 提取数据',
    summary: '把网页 HTML 解析成文档树，用 CSS 选择器定位元素，提取文本与属性，整理成结构化数据。',
    keyTakeaway:
      '优先用 select / select_one 写 CSS 选择器定位元素；提取前先判断元素是否存在。抓取前确认网站的使用条款与 robots.txt，控制请求频率。',
    difficulty: 'intermediate',
    estimatedMinutes: 40,
    priority: 'ecosystem',
    tags: ['BeautifulSoup', 'HTML 解析', 'CSS 选择器', '爬虫'],
    prerequisites: ['py-requests-api'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-bs4-select',
        title: '从商品列表页提取名称与价格',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'parse_products.py',
            kind: 'neutral',
            language: 'python',
            filename: 'parse_products.py',
            code: code`
              from bs4 import BeautifulSoup

              html = """
              <ul class="products">
                <li class="item" data-sku="K-01"><a href="/p/k01">静音键盘</a><span class="price">¥199</span></li>
                <li class="item" data-sku="M-02"><a href="/p/m02">无线鼠标</a><span class="price">¥59</span></li>
                <li class="item" data-sku="H-03"><a href="/p/h03">降噪耳机</a></li>
              </ul>
              """

              soup = BeautifulSoup(html, "html.parser")
              for item in soup.select("ul.products li.item"):
                  link = item.select_one("a")
                  price = item.select_one("span.price")
                  print(
                      item["data-sku"],
                      link.get_text(strip=True),
                      link["href"],
                      price.get_text(strip=True).lstrip("¥") if price else "缺货",
                  )
            `,
            highlightLines: [12, 14],
            explanation:
              'select 返回所有匹配元素的列表，select_one 返回第一个或 None；第三个商品没有价格标签，提前判断就不会因为对 None 调用 get_text 而崩溃。',
            preset: {
              status: 'success',
              stdout: 'K-01 静音键盘 /p/k01 199\nM-02 无线鼠标 /p/m02 59\nH-03 降噪耳机 /p/h03 缺货\n',
            },
          },
        ],
        tags: ['select', 'get_text'],
      },
    ],
    videos: [{ resourceId: 'res-py-video-corey-bs4', focus: '完整观看' }],
    references: [{ resourceId: 'res-bs4-docs', focus: 'CSS selectors 与 Navigating the tree 两章' }],
    caseIds: [],
    pitfalls: [
      {
        title: '页面内容由 JavaScript 渲染',
        description: 'requests 拿到的 HTML 里找不到目标元素，因为数据是浏览器执行脚本后才加载出来的。',
        fix: '先在浏览器开发者工具的“网络”面板中找到数据接口直接请求 JSON；确实需要渲染时改用 Playwright。',
      },
      {
        title: '不加判断地链式取值',
        description: 'soup.select_one(".price").get_text() 在元素不存在时抛出 AttributeError: \'NoneType\' object has no attribute \'get_text\'。',
        fix: '先把 select_one 的结果存进变量并判断是否为 None，再提取文本或属性。',
      },
    ],
    checklist: [
      { id: 'css-select', text: '能用 CSS 选择器定位元素并提取文本与属性' },
      { id: 'missing-element', text: '能安全处理元素缺失的情况' },
      { id: 'crawl-ethics', text: '抓取前会检查使用条款与 robots.txt，并控制请求频率' },
    ],
  },
  {
    id: 'py-playwright',
    slug: 'playwright',
    subjectId: 'python',
    moduleId: 'py-mod-network',
    order: 4,
    title: 'Playwright：浏览器自动化',
    summary: '用代码驱动真实浏览器：打开页面、填写表单、点击按钮、等待元素出现、截图，适合需要 JavaScript 渲染或交互操作的场景。',
    keyTakeaway:
      '使用 locator 定位元素并依赖 Playwright 的自动等待，不要写固定的 time.sleep；首选按角色、文本、标签定位，比 CSS 路径更稳定。',
    difficulty: 'intermediate',
    estimatedMinutes: 45,
    priority: 'ecosystem',
    tags: ['Playwright', '浏览器自动化', 'locator', '截图'],
    prerequisites: ['py-beautifulsoup'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-playwright-search',
        title: '自动搜索并截图',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '固定等待 + 脆弱选择器',
            kind: 'bad',
            language: 'python',
            code: code`
              import time
              from playwright.sync_api import sync_playwright

              with sync_playwright() as p:
                  page = p.chromium.launch().new_page()
                  page.goto("https://shop.example.com")
                  page.fill("#app > div:nth-child(2) > form > input", "键盘")
                  page.click("#app > div:nth-child(2) > form > button")
                  time.sleep(5)   # 猜测结果 5 秒内会出现
                  page.screenshot(path="result.png")
            `,
            explanation: '页面结构稍有变化选择器就失效；网络慢时 5 秒不够，网络快时又白白浪费时间。',
          },
          {
            id: 'good',
            label: 'locator + 自动等待',
            kind: 'good',
            language: 'python',
            code: code`
              from playwright.sync_api import expect, sync_playwright

              with sync_playwright() as p:
                  browser = p.chromium.launch()
                  page = browser.new_page()
                  page.goto("https://shop.example.com")
                  page.get_by_role("searchbox", name="搜索商品").fill("键盘")
                  page.get_by_role("button", name="搜索").click()
                  results = page.locator(".result-item")
                  expect(results.first).to_be_visible()   # 自动等待，默认最长 5 秒
                  print(results.count())
                  page.screenshot(path="result.png", full_page=True)
                  browser.close()
            `,
            highlightLines: [7, 8, 10],
            explanation: '按无障碍角色和可见名称定位，贴近用户看到的页面；expect 会反复检查直到条件满足或超时。',
          },
        ],
        tags: ['locator', '自动等待'],
      },
      {
        id: 'py-playwright-install',
        title: '安装与录制脚本',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'shell',
            kind: 'neutral',
            language: 'bash',
            code: code`
              uv add playwright
              uv run playwright install chromium     # 下载浏览器内核（约 150 MB）
              uv run playwright codegen https://shop.example.com   # 打开浏览器录制操作，自动生成代码
            `,
            explanation: 'codegen 会把你在浏览器中的点击、输入实时转换成 Python 代码，是学习定位写法最快的方式。',
          },
        ],
        tags: ['安装', 'codegen'],
      },
    ],
    videos: [],
    references: [
      { resourceId: 'res-playwright-python-docs', focus: 'Getting started、Locators 与 Auto-waiting 三章' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '用 time.sleep 等待页面',
        description: '固定等待要么太短导致元素还没出现就操作而失败，要么太长拖慢整个脚本。',
        fix: '使用 locator 的自动等待或 expect 断言；需要等网络请求时用 page.wait_for_response。',
      },
      {
        title: '在 asyncio 代码中使用同步接口',
        description: '在已经运行事件循环的环境（如 Jupyter、FastAPI）里调用 sync_playwright 会报错：It looks like you are using Playwright Sync API inside the asyncio loop。',
        fix: '在异步环境中改用 playwright.async_api 的 async_playwright，所有操作加 await。',
      },
    ],
    checklist: [
      { id: 'locators', text: '能用 get_by_role / get_by_text 等方式定位元素' },
      { id: 'auto-wait', text: '能用自动等待与 expect 替代固定 sleep' },
      { id: 'codegen', text: '能用 codegen 录制操作并整理成脚本' },
    ],
  },
];
