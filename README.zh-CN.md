# Agent Ledger

**纯本地 AI 订阅回本审计 · Token 浪费体检医生 · 零假数据全球/15 国段位标尺与真实活人榜**

[English](./README.md) · [离线交互 Demo](./docs/index.html) · [免费活人榜后端 ($0/月)](./worker/README.md) · [技术路线图](./docs/ROADMAP.md) · 姊妹项目：[Agent Office](https://github.com/jeffkk23/agent-office)

---

市面上大多数 Token 统计工具只告诉你「昨天烧了 4,800 万 Token」。
**Agent Ledger** 做到 **0 外部依赖、0 接 API、0 假人榜单**，直接回答重度 AI 玩家最关心的 5 个现实问题：

1. **我每月花 $100–$400 买的多个 AI 订阅，到底回本了没？哪个在吃灰？**
2. **我的 Token 到底漏在了哪里？**（缓存评级 `A–D` + 失控会话定位 + 每月可省美元）
3. **本机或远端 Mac Studio / Linux GPU 服务器上的本地模型帮我省了多少真金白银？**（内置 LM Studio 缓存防双算＋可选只读 SSH 节点）
4. **我的近 30 天算力在全球和本国排前百分之多少？**（离线默认严格使用 **15 国 P25–P99 行业参考刻度尺**，绝不编造假用户名；仓内自带 **$0/月 Cloudflare Workers + D1** 真人活人榜后端，3 分钟免费部署）
5. **三端隐私脱敏传播凭证**：2x Retina 账单排名卡 PNG + GitHub 主页 SVG 徽章 + 终端 ASCII 收据（`npx agent-ledger --card`）

## 3 秒启动（Node >= 18）

```bash
# 扫描本机 10+ AI 工具日志（纯本地只读，零 API）
npx agent-ledger

# 终端 1 秒输出 ASCII 账单与段位卡
npx agent-ledger --card

# 无需本地日志直接体验 3 套画像 + 15 国标尺
npx agent-ledger --demo --preset overpaying --country CN

# 自愿（Opt-in）仅上传 6 个匿名数字加入真实活人榜
npx agent-ledger --publish --endpoint https://your-hub.workers.dev --handle yourname --country CN
```

## 开源协议

MIT © [Jeff Feng](https://github.com/jeffkk23)
