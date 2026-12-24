# Agent Ledger

**纯本地 AI 订阅回本审计 · Token 浪费体检医生 · 全球与国家 Token 排行榜**

[English](./README.md) · [离线交互 Demo](./docs/index.html) · [冲星路线图](./docs/PROGRAM_ROADMAP.md) · 姊妹项目：[Agent Office](https://github.com/jeffkk23/agent-office)

---

市面上大多数 Token 统计工具只告诉你「昨天烧了 4,800 万 Token」。
**Agent Ledger** 直接回答重度 AI 玩家最关心的 5 个现实问题：

1. **我的 AI 用量在全球和本国到底排前百分之多少？**
   内置 **全球总榜 + 15 个国家/地区分榜**（美国、中国大陆、日本、英国、德国、新加坡、加拿大、韩国、印度、法国、澳大利亚、中国香港、中国台湾、荷兰、巴西）。切换所在国家立刻看到你在当地的排位百分比、超过多少当地开发者，以及与当地中位数的倍数差（100% 本地测算，匿名上榜可选）。
2. **我每月花 $100–$400 买的多个 AI 订阅，到底回本了没？哪个在吃灰？**
   勾选真实套餐，实时核验回本倍数，揪出吃灰订阅并计算退订/降档可省美元。
3. **我的 Token 到底漏在了哪里？**
   内置 **Token 浪费体检医生**：给近 30 天缓存命中率打分（`A–D`），定位失控烧钱会话并开出可省美元处方。
4. **本地大模型帮我省了多少真金白银？**
   自动扫描 LM Studio（内置 `cache_read` 防双算去重）与 Ollama，折算本地算力真实省下的云端费用。
5. **一键导出社交传播凭证（零隐私泄露）**
   - **2x Retina 脱敏账单排名卡 PNG**：自动印上 `ROI 倍数 + 本地省钱 + 全球前 X% + 本国前 X%`
   - **GitHub 主页 SVG 徽章**：一键下载或复制 Markdown 嵌入个人主页
   - **终端 ASCII 账单卡**：命令行敲 `npx agent-ledger --card` 1 秒出图

## 3 秒启动（零第三方依赖 · Node >= 18）

```bash
# 扫描本机真实日志（100% 离线只读）
npx agent-ledger

# 终端直接输出 ASCII 账单与排名卡
npx agent-ledger --card

# 无需任何本机日志，直接体验 3 套画像 + 指定国家榜
npx agent-ledger --demo --preset overpaying --country CN
```

## 开源协议

MIT © [Jeff Feng](https://github.com/jeffkk23)
