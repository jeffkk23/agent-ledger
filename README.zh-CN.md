# Agent Ledger

**纯本地 AI 订阅回本审计 · Token 浪费体检医生 · 跨工具算力总账**

[English](./README.md) · [冲星路线图](./docs/PROGRAM_ROADMAP.md) · 姊妹项目：[Agent Office](https://github.com/jeffkk23/agent-office)

---

市面上大多数 Token 统计工具只告诉你「昨天烧了 4,800 万 Token」。
**Agent Ledger** 直接回答重度 AI 玩家最关心的 4 个现实问题：

1. **我每月花 $100–$400 买的多个 AI 订阅，到底回本了没？哪个在吃灰？**
   在页面直接勾选你的真实套餐（Claude Pro/Max、ChatGPT Plus/Pro、Google AI Pro/Ultra、Cursor 等），实时计算近 30 天回本倍数，揪出吃灰订阅提醒降档或退订。
2. **我的 Token 到底漏在了哪里？**
   内置 **Token 浪费体检医生**：给近 30 天缓存命中率打分（`A–D`），定位未压缩的长对话烧钱黑洞，并估算每月可省美元。
3. **本地大模型帮我省了多少真金白银？**
   同时扫描 LM Studio（内置 `cache_read` 防双算去重）与 Ollama，按公开开源 API 中位价核算本地算力省下的真实美元。
4. **一键导出 2x 高清隐私脱敏「AI 算力账单卡」PNG**
   自动剥离全部项目名与会话标题，可直接分享到 X / Reddit / 小红书 / 朋友圈。

## 3 秒启动（零第三方依赖 · Node >= 18）

```bash
# 扫描本机真实日志（100% 离线只读）
npx agent-ledger

# 无需任何本机日志，直接体验 3 套真实画像 Demo
npx agent-ledger --demo
npx agent-ledger --demo --preset overpaying
npx agent-ledger --demo --preset local

# 输出标准 JSON 审计报告
npx agent-ledger --json
```

## 隐私与安全铁律

- **零外网请求**：仅监听 `127.0.0.1`，无遥测、无上报。
- **纯只读扫描**：绝不改写任何工具的本地目录与日志。
- **零凭证接触**：绝不读取账号 Cookie、API Key 或完整聊天正文。
- **单调防丢账本**：原子双备份落盘，原工具清理旧日志也不会导致历史归零。

## 开源协议

MIT © [Jeff Feng](https://github.com/jeffkk23)
