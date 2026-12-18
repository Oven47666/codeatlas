## 一次 HTTP 请求由什么组成

天气、汇率、快递进度、企业内部系统、大模型服务……几乎所有在线服务都通过 :term[HTTP 接口]{id=py-term-http-request}（常说的 API）对外提供数据。调用接口就是你的程序向服务器发送一个**请求**，服务器回一个**响应**：

| 部分 | 作用 | 例子 |
| --- | --- | --- |
| 方法 | 要做什么 | `GET` 读取数据，`POST` 提交数据 |
| URL | 找哪个服务的哪个资源 | `https://api.open-meteo.com/v1/forecast` |
| 查询参数 | 读取时的条件，跟在 URL 的 `?` 后面 | `?latitude=31.23&longitude=121.47` |
| 请求头 | 附加信息：身份令牌、期望的数据格式 | `Authorization: Bearer ...` |
| 请求体 | 提交的数据，常用 JSON 格式 | `{"sku": "K-01", "quantity": 2}` |
| 状态码（响应） | 这次请求的结果 | `200` 成功，`404` 不存在 |
| 响应体（响应） | 返回的数据 | 一段 JSON |

:term[状态码]{id=py-term-status-code}是判断请求结果的第一依据，按第一位数字分类：

| 状态码 | 含义 | 你该怎么做 |
| --- | --- | --- |
| `200` / `201` | 成功 / 创建成功 | 解析响应体 |
| `400` | 请求有误，例如参数缺失或格式不对 | 检查自己发送的参数，重试没用 |
| `401` / `403` | 没有登录 / 没有权限 | 检查令牌是否正确、是否过期 |
| `404` | 资源不存在 | 检查 URL 和编号 |
| `429` | 请求太频繁，被限流 | 等一会儿再试，降低频率 |
| `500` / `502` / `503` | 服务器出错或暂时不可用 | 可以稍后重试 |

规律是：**4 开头是调用方的问题，5 开头是服务方的问题。**

## 第一个请求

`requests` 是 Python 最常用的 HTTP 库，先在项目中安装：`uv add requests`。下面向 Open-Meteo 的公开天气接口查询上海当前的气温（这个接口不需要注册，本阶段的实战案例也会用到它）：

```python
import requests

resp = requests.get(
    "https://api.open-meteo.com/v1/forecast",
    params={"latitude": 31.23, "longitude": 121.47, "current": "temperature_2m"},
    timeout=10,
)
resp.raise_for_status()
data = resp.json()
print(resp.status_code, data["current"]["temperature_2m"])
```

运行后会打印 `200` 和一个气温数字，气温随时间变化，每次运行都可能不同。（本站的核对环境没有安装 requests，本节用到 requests 的示例没有实际运行；涉及网络的输出本身也会随时间和网络状况变化。）

这几行代码里有三个习惯，每一次调用接口都要保持：

1. **查询参数交给 `params`**，不要自己拼接到 URL 上；
2. **设置 `timeout`**，不让程序无限期地等下去；
3. **解析前先 `raise_for_status()`**，它遇到 4xx 或 5xx 时抛出异常。若只接受 2xx，另行检查 `200 <= resp.status_code < 300`。

`resp` 是一个响应对象，常用的属性如下：

| 属性 / 方法 | 内容 |
| --- | --- |
| `resp.status_code` | 状态码，整数 |
| `resp.ok` | 状态码小于 400 时为 `True` |
| `resp.json()` | 把响应体按 JSON 解析成字典或列表 |
| `resp.text` | 响应体的原始文本 |
| `resp.headers` | 响应头，像字典一样读取，键不区分大小写 |
| `resp.url` | 实际请求的完整 URL（包括编码后的查询参数） |
| `resp.elapsed` | 从发送请求到收到响应头花了多久 |

## 查询参数交给 params

URL 里不能直接出现空格、中文和 `&` 这类有特殊含义的字符，必须先**编码**。`params` 会自动完成这一步，它的编码规则和标准库的 `urlencode` 相同：

```python
from urllib.parse import urlencode

params = {"q": "机械键盘 & 静音", "page": 1}
print(urlencode(params))
print("https://api.example.com/products?q=" + "机械键盘 & 静音")
```

```text
q=%E6%9C%BA%E6%A2%B0%E9%94%AE%E7%9B%98+%26+%E9%9D%99%E9%9F%B3&page=1
https://api.example.com/products?q=机械键盘 & 静音
```

第一行是正确编码后的结果：中文变成了 `%E6%9C%BA` 这样的编码，空格变成了 `+`，关键字里的 `&` 变成了 `%26`。第二行是手动拼接的结果：服务器会把 `&` 当作参数之间的分隔符，收到的搜索词只剩“机械键盘 ”，后半截变成了一个莫名其妙的参数。“代码示例”区的 [带参数与超时的 GET 请求](#snippet-py-requests-get) 把两种写法放在一起对比。

## 状态码检查与异常处理

`raise_for_status()` 在状态码为 4xx 或 5xx 时抛出 `requests.HTTPError`。如果不调用它，服务器返回的错误页面会被当作正常数据去解析，报出的往往是一个让人摸不着头脑的 JSON 解析错误。

`requests` 的异常都继承自 `requests.RequestException`，按需要处理的粒度捕获：

| 异常 | 什么时候发生 |
| --- | --- |
| `requests.Timeout` | 连接或读取超时 |
| `requests.ConnectionError` | 网络不通、域名解析失败、对方拒绝连接 |
| `requests.HTTPError` | `raise_for_status()` 发现 4xx / 5xx 状态码 |
| `requests.RequestException` | 以上所有请求异常的父类 |

```python
import requests

def fetch_temperature(latitude: float, longitude: float) -> float | None:
    try:
        resp = requests.get(
            "https://api.open-meteo.com/v1/forecast",
            params={"latitude": latitude, "longitude": longitude, "current": "temperature_2m"},
            timeout=(3, 10),
        )
        resp.raise_for_status()
    except requests.Timeout:
        print("天气接口超时，稍后再试")
        return None
    except requests.RequestException as err:
        print("请求失败：", err)
        return None
    return resp.json()["current"]["temperature_2m"]
```

`timeout=(3, 10)` 是一个元组：建立连接最多等 3 秒，等待服务器返回数据最多 10 秒。只写一个数字时，两者都用这个值。和 [异常处理](/learn/python/exceptions) 一节讲的一样，只捕获你知道如何处理的异常：这里:term[超时]{id=py-term-timeout}给出友好提示，其他请求错误统一记录下来。

:::warning{title="requests 默认没有超时"}
不传 `timeout` 时，`requests` 会一直等下去。对方服务器卡住不响应，你的脚本就永远停在那一行；如果这是每 5 分钟运行一次的定时任务，卡住的进程会越积越多。**每一个请求都显式写上 `timeout`**，这是代码审查时最容易发现、也最容易被 AI 漏掉的一点。
:::

## POST：提交 JSON 数据

向服务器提交数据（创建订单、发送消息、调用大模型）通常用 `POST`，数据放在请求体中，格式多为 JSON：

| 参数 | 请求体格式 | 自动设置的 `Content-Type` | 用于 |
| --- | --- | --- | --- |
| `json=字典` | JSON 文本 | `application/json` | 绝大多数现代接口 |
| `data=字典` | 表单编码 `a=1&b=2` | `application/x-www-form-urlencoded` | 传统的网页表单提交 |

```python
import os

import requests

token = os.environ["SHOP_API_TOKEN"]          # 令牌从环境变量读取，不写进代码
resp = requests.post(
    "https://api.example.com/orders",
    json={"sku": "K-01", "quantity": 2},
    headers={"Authorization": f"Bearer {token}"},
    timeout=10,
)
resp.raise_for_status()
print(resp.json()["order_id"])
```

`json=` 会把字典序列化成 `{"sku": "K-01", "quantity": 2}` 放进请求体，不需要自己调用 `json.dumps`。示例中的 `api.example.com` 是文档专用的示例域名，换成你实际要调用的接口地址即可。

需要连续调用同一个服务很多次时，用 `requests.Session()`：它在多次请求之间复用网络连接，还可以统一设置公共的请求头，见“代码示例”区的 [用 Session 复用连接并统一处理错误](#snippet-py-requests-session)。

:::tip{title="密钥永远不进代码"}
API 令牌、密码这类密钥一旦写进代码、提交到仓库，任何能看到代码的人都能用你的身份调用接口，事后删除提交记录也来不及了。从环境变量或 `.env` 文件读取，并把 `.env` 加入 `.gitignore`，做法见 [环境变量与密钥安全](/learn/python/env-secrets)。
:::

## 遇到 429 和 5xx：有节制地重试

网络和服务器偶尔出错是常态，对**临时性**的错误（超时、`429`、`503`）可以等一会儿再试，但要遵守两条规则：**设置最大重试次数**，**每次等待的时间逐渐加长**（例如 1 秒、2 秒、4 秒，称为指数退避）。

```python
import time

import requests

def get_with_retry(url: str, params: dict, max_attempts: int = 3) -> dict:
    for attempt in range(1, max_attempts + 1):
        try:
            resp = requests.get(url, params=params, timeout=10)
            if resp.status_code not in (429, 500, 502, 503):
                resp.raise_for_status()
                return resp.json()
        except (requests.Timeout, requests.ConnectionError):
            pass
        if attempt < max_attempts:
            time.sleep(2 ** (attempt - 1))       # 依次等待 1 秒、2 秒
    raise RuntimeError(f"请求 {url} 连续失败 {max_attempts} 次")
```

`400`、`401`、`404` 这类 4xx 错误不在重试之列：参数错了、令牌错了，重试一百次结果也一样，`raise_for_status()` 会让它们立即报错。

:::deep-dive{title="一次请求在网络上经历了什么，为什么 POST 不能随便重试"}
`requests.get(...)` 的背后大致有这几步：

1. **DNS 解析**：把 `api.open-meteo.com` 翻译成服务器的 IP 地址；
2. **建立 TCP 连接**：和服务器的 443 端口完成三次握手，`timeout` 元组的第一个数字限制的就是这一步；
3. **TLS 握手**：协商加密方式、校验服务器证书，之后的通信都是加密的（这就是 `https` 中 s 的含义）；
4. **发送请求**：请求行 `GET /v1/forecast?latitude=... HTTP/1.1`、请求头、请求体；
5. **等待并读取响应**：`timeout` 的第二个数字限制的是“两次收到数据之间最多等多久”，而不是整个下载的总时长。

前三步每次都要花费几十到几百毫秒。`Session` 能让后续请求复用已经建立好的连接（HTTP keep-alive），直接从第 4 步开始，所以连续调用同一个服务时快得多。

关于重试，HTTP 规定 `GET` 应该是**安全**的（只读，不改变服务器上的数据），重复执行没有副作用；`POST` 则不是，一次“创建订单”的请求如果在服务器已经处理完、但响应在路上丢失时被重试，就会产生两笔订单。所以自动重试通常只对 `GET` 开启；需要重试 `POST` 时，接口要支持**幂等键**：客户端为每次操作生成一个唯一编号放进请求头，服务器发现同一编号已经处理过，就直接返回上次的结果，而不是再执行一遍。
:::

## 在实战中练习

1. 调用 Open-Meteo 接口，查询北京（纬度 39.90，经度 116.40）当前的气温和风速（`current` 参数写成 `temperature_2m,wind_speed_10m`），打印 `resp.url`，观察参数是如何编码的。
2. 故意把接口地址改错一个字母，分别观察“不调用 `raise_for_status()`”和“调用它”时的报错有什么不同。
3. 把 `fetch_temperature` 的 `timeout` 改成 `0.001`，确认程序走进了超时分支，而不是卡住。

学完这一节，去做本阶段的综合实战 [多城市天气日报](/projects/py-case-weather-report)：查询几个城市未来三天的气温与降水概率，生成一份文本日报；某个城市请求失败时，其余城市照常输出。
