<div align="center">

<img src="web/favicon.svg" width="56" height="56" alt="Agent Ledger" />

# Agent Ledger · AI 算力账单

**你订了一堆 AI，到底用了多少？在全世界能排第几？**

10 秒拉出你的纯本地 AI 订阅账单、Token 浪费体检报告，以及全球 & 15 国算力排位卡。<br />
零第三方依赖 · 无需 API Key · 绝不造假榜。

[English](README.md) · [简体中文](README.zh-CN.md) · 姊妹项目：[Agent Office](https://github.com/jeffkk23/agent-office)

[![免安装在线试玩](https://img.shields.io/badge/免安装在线试玩-直接点开看效果-10b981?style=flat-square)](https://jeffkk23.github.io/agent-ledger/?lang=zh&country=CN)
[![零依赖](https://img.shields.io/badge/零依赖-仅需_Node.js_18+-0f172a?style=flat-square)](#10-秒上手)
[![单测全绿](https://img.shields.io/badge/自动化测试-18_项全通过-2563eb?style=flat-square)](#给极客的底层细节)
[![License: MIT](https://img.shields.io/badge/开源协议-MIT-334155?style=flat-square)](LICENSE)

<br />

<a href="https://jeffkk23.github.io/agent-ledger/?lang=zh&country=CN">
  <img src="assets/demo-zh-cn-rank.png" alt="Agent Ledger 中文主界面：近 30 天订阅回本倍数、本地模型省钱、缓存评级与全球/中国大陆排位" width="100%" />
</a>

*一眼看清每月订阅回本了没、自己在全世界和本国排前百分之多少，顺手把白烧额度的漏水会话揪出来。*

</div>

---

## 为什么做这个工具

现在重度用 AI 的人，电脑里大概率同时挂着好几个订阅：Claude、ChatGPT、Gemini、Cursor，再加上自己电脑上跑的本地大模型，每个月加起来随随便便就是 **$100 到 $400**。

我自己越用越想搞明白三个很实在的问题：

- **每个人订阅了这么多，到底用了多少？** 哪一个是真用回本的超值主力，哪一个其实像健身房年卡一样在悄悄吃灰？
- **在全世界能排多少？** 天天跟 AI 对话写代码，放眼全球、或者放在自己所在的国家，我到底算轻度玩家还是重度极客？
- **看看自己的 AI 用量到底怎么样。** 缓存有没有打穿在白白浪费额度？自己电脑跑的本地大模型到底帮我省了多少真金白银？

市面上大多数 Token 统计工具只会冷冰冰甩你一句「昨天烧了 4,800 万 Token」——看完还是不知道值不值、排第几、哪里在漏水。所以我顺手写了 **Agent Ledger**：纯本地只读扫描你电脑里已有的日志，不填 API Key、不上传隐私，10 秒给你算出一笔明明白白的账。

---

## 10 秒上手

### 1. 打开浏览器直接玩（免安装）

👉 **[点开中文在线互动 Demo →](https://jeffkk23.github.io/agent-ledger/?lang=zh&country=CN)**

顶部一键切换 3 套真实画像 × 15 个国家/地区：
- **Power Builder ($219/月)** — 多工具重度玩家，订阅回本 22 倍，中国大陆前 4.4% / 全球前 3.2%
- **Over-Payer ($420/月)** — 同时开了 4 个顶配订阅，结果两个吃灰、缓存狂漏水
- **Local GPU Hybrid ($40/月)** — 大量任务分流给本地大模型，真金白银省下云端月费

### 2. 在自己电脑上实跑（零依赖 · Node.js >= 18）

不用 `npm install` 装一堆包，也不用填任何 API Key，直接跑：

```bash
# 直接从 GitHub 启动（纯本地只读扫描，自动打开浏览器看板）
npx github:jeffkk23/agent-ledger

# 或者直接在终端打印一张清爽的 ASCII 账单与排位卡
npx github:jeffkk23/agent-ledger --card

# 本机还没装太多 AI 工具？先用内置模拟数据看效果
npx github:jeffkk23/agent-ledger --demo --preset overpaying --country CN
```

或者 `git clone` 直接运行（零构建、零第三方依赖）：

```bash
git clone https://github.com/jeffkk23/agent-ledger.git
cd agent-ledger
node bin/cli.js
```

常用参数：

```bash
node bin/cli.js --card                  # 终端输出 ASCII 账单与排位卡
node bin/cli.js --json                  # 输出完整 JSON 审计报告
node bin/cli.js --port 8080             # 自定义端口（默认 18933）
node bin/cli.js --no-open               # 只启动服务不自动弹浏览器
```

---

## 你能一眼看清什么

- **全球 & 15 国算力排位（绝不造假榜）**：支持美国、中国大陆、日本、英国、德国、新加坡、中国香港、中国台湾等 15 个国家/地区一键切换，秒看自己近 30 天在全球和本国排 **前 X.X%**、是当地中位数的几倍。离线模式严格使用透明的 `P25–P99` 参考刻度尺，**绝不编造假用户名**；如果想和真实玩家拼榜，仓内自带 **$0/月 Cloudflare Workers + D1** 活人榜后端（[`worker/`](./worker/README.md)），3 分钟免费部署。
- **订阅回本审计，揪出吃灰月费**：勾选你的真实套餐（Claude Pro/Max、ChatGPT Plus/Pro、Google AI Pro/Ultra、Cursor），严格只拿「已订阅平台的等效价值 ÷ 实付月费」算回本倍数（绝不拿按量 API 凑数），吃灰订阅一眼标红。
- **Token 浪费体检医生**：给近 30 天缓存命中率打 `Grade A–D` 评级，明确区分**能真省下来的月费现金**（退订/降档吃灰套餐）和**可释放的算力配额空间**（尽早 `/compact` 或拆分失控长会话）。
- **本地大模型真实省钱账本（支持远端 Mac / GPU 服务器）**：自动统计 LM Studio（内置 `cache_read` 防双算去重）与 Ollama 省下的云端费用，并支持通过只读 SSH 同步局域网/远程 Mac Studio 或 Linux GPU 主机日志。
- **一键导出脱敏晒单图，零隐私泄露**：支持导出 **2x 高清账单排名卡 PNG**、**GitHub 主页 SVG 徽章** 和 **终端 ASCII 收据**，导出前自动剥离所有代码库名称、本地路径和提示词内容。

<p align="center">
  <img src="assets/demo-overpaying-doctor.png" alt="Agent Ledger 揪出 $420/月 吃灰订阅与低缓存漏水会话" width="100%" />
</p>

*在下个月扣款前，先看清楚哪些订阅在吃灰、哪些长对话把缓存打穿了。*

<p align="center">
  <img src="assets/receipt-card-preview-zh.png" alt="Agent Ledger 2x 高清中文脱敏账单与排名分享卡 PNG" width="92%" />
</p>

*一键生成 2x 高清脱敏晒单图：回本倍数、本地省钱、全球前 X% 与本国前 X% 一张图讲清。*

---

## 支持哪些 AI 工具（纯本地只读 · 零 API Key）

| 工具 / 来源 | 本机只读扫描路径 | 说明 |
|---|---|---|
| **Claude Code** | `~/.claude/projects/**/*.jsonl` + `statusline_rate_limits.json` | Message-ID 去重 + 5h/7d 配额缓存 |
| **OpenAI Codex** | `~/.codex/sessions/**/*.jsonl` + `state_5.sqlite` | 单轮增量统计 + SQLite 归档补全（Node >= 22） |
| **Antigravity / Gemini** | `~/.gemini/antigravity*/brain/**/transcript.jsonl` | 按步去重 + 价格映射 + 5h/7d 配额缓存 |
| **Gemini CLI** | `~/.gemini/tmp/*/chats/session-*.json` | 精确区分输入 / 缓存 / 输出 / 思考 Token |
| **Cursor** | `Cursor/User/globalStorage/state.vscdb` + `~/.cursor/projects` | 原生只读 `node:sqlite`（Node >= 22）+ CLI JSONL |
| **Cline / Roo Code** | `VS Code / Cursor / Windsurf` 扩展 `tasks/*/ui_messages.json` | 精确拆分 `tokensIn` / `tokensOut` / 缓存 |
| **OpenCode / WorkBuddy** | `~/.local/share/opencode`, `~/.workbuddy/projects` | JSONL 用量记录 |
| **LM Studio / Ollama** | `~/.lmstudio/server-logs/*.log`, `~/.ollama/logs/server.log` | 修复 LM Studio 缓存双算与 Ollama 正则误匹配 |
| **远端 GPU / Mac Studio** | 可选只读 SSH（`BatchMode=yes`，页面内配置） | 远端零安装；本地自动缓存防断网 |

---

## 自愿加入真实活人榜（$0/月 免费自托管）

默认完全离线零联网。如果你想搭建个人、团队或社区的真实活人排行榜，只需 3 分钟免费部署 [`worker/`](./worker/README.md) 中的 Cloudflare Workers + D1 后端，然后自愿上传严格限定的 **7 个匿名字段**（随机设备哈希 + 6 个汇总数字，绝不含任何提示词或路径）：

```bash
npx github:jeffkk23/agent-ledger --publish \
  --endpoint https://your-hub.workers.dev \
  --handle yourname \
  --country CN
```

---

## 给极客的底层细节

约 4,900 行零依赖 Node.js + 原生前端代码，配套 18 项单元测试与回归测试（`npm test`）。

<details>
<summary><strong>点击展开：解析器精度、防轮转单调账本、零隐私落盘与本机安全边界</strong></summary>

- **零编译原生只读 SQLite（Node >= 22）**：直接调用 Node 内置 `node:sqlite` 以只读模式解析 Cursor `state.vscdb` 与 Codex `state_5.sqlite` 归档，无需编译原生 C++ 插件；Node 18–21 自动平滑回退 JSONL 扫描。
- **计量与防误算护栏**：修正 LM Studio `input_tokens` 重复包含 `cache_read` 的双算坑；修正 Ollama 日志中 `eval_count` 误匹配 `prompt_eval_count` 的问题；订阅回本倍数严格按「已订平台等效估值 ÷ 实付月费」同口径核算。
- **日志轮转安全的单调账本（`src/core/ledger.js`）**：按日持久化在 `~/.agent-ledger/ledger.json` 并维护原子级双备份 `ledger.lastgood.json`，避免工具日志轮转或清空后历史数据丢失。
- **零提示词存储红线**：全程跳过凭据、Cookie、API Key 与完整对话正文；标题脱敏自动剔除路径与 URL；硬拦截 `--demo --publish` 防止模拟数据污染真实活人榜。
- **本机安全防护（`src/server.js` 与 `src/providers/remote-ssh.js`）**：严格绑定 `127.0.0.1`；`POST /api/config` 强制校验 `Host`、`Origin`、`Sec-Fetch-Site` 与 JSON `Content-Type` 防御 CSRF 与 DNS Rebinding；远端 SSH 主机名走严格正则白名单与参数数组（`execFileSync`，零 Shell 拼接注入）。

</details>

## 开源协议

[MIT](LICENSE) © [Jeff Feng](https://github.com/jeffkk23) — 欢迎提交 PR 扩展更多 AI 工具解析器、价格表或语言支持。
