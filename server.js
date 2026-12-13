import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();
const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const DEEPSEEK_API_URL = "https://api.deepseek.com/chat/completions";

// ============================================================
// 收费白名单：你在发卡平台卖出的兑换码，就填在这里
// ============================================================
const VALID_VIP_TOKENS = [
  "COFFEE-VIP-8888",
  "COFFEE-VIP-9999",
  "VIP-TEST-1234"
];

const ipUsage = new Map();
const FREE_LIMIT = 5; // 稍微调高了免费次数，让用户能体验到“多轮聊天”

// ============================================================
// 咖啡顾问 Prompt
// ============================================================
const SYSTEM_INSTRUCTIONS =
  "你是 Coffee IQ 的专业咖啡顾问，使用繁体中文或用户所用语言回答。" +
  "服务对象是忙碌上班族。回答要简单、实用、可执行，不要虚构咖啡店价格或即时库存。" +
  "推荐饮品时说明风味、咖啡因注意事项及预算不确定性。" +
  "冲泡建议要提供粉水比、温度、时间等合理起点，并提醒依豆子与器材微调。" +
  "健康问题不作诊断，不鼓励过量摄取咖啡因。回答结尾给一个简短下一步，并主动抛出问题引导用户继续对话。";

// 1. VIP 兑换码激活
app.post("/api/activate", (req, res) => {
  const { token } = req.body || {};
  if (!token) return res.status(400).json({ error: "请提供兑换码" });
  if (VALID_VIP_TOKENS.includes(token.trim())) {
    return res.json({ success: true, message: "VIP 激活成功" });
  }
  return res.status(400).json({ error: "无效的兑换码" });
});

// 2. 咖啡建议接口（支持多轮对话）
app.post("/api/coffee-advice", async (req, res) => {
  try {
    const clientIp = req.ip || req.socket.remoteAddress;
    const { messages, vipToken } = req.body || {};
    
    // VIP 防刷逻辑
    const isVip = vipToken && VALID_VIP_TOKENS.includes(vipToken.trim());
    if (!isVip) {
      const today = new Date().toDateString();
      const userRecord = ipUsage.get(clientIp) || { date: today, count: 0 };
      if (userRecord.date !== today) {
        userRecord.date = today;
        userRecord.count = 0;
      }
      if (userRecord.count >= FREE_LIMIT) {
        return res.status(403).json({ error: "免费次数已用完。请升级 VIP，输入兑换码即可无限提问。" });
      }
      userRecord.count++;
      ipUsage.set(clientIp, userRecord);
    }

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) return res.status(503).json({ error: "服务器未设定 API Key。" });

    // 验证对话历史
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "请提供对话内容。" });
    }

    // 组装发给 DeepSeek 的对话历史
    const apiMessages = [
      { role: "system", content: SYSTEM_INSTRUCTIONS },
      ...messages.slice(-10) // 只保留最近10条对话，防止太长超 token
    ];

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 45000);

    const response = await fetch(DEEPSEEK_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL || "deepseek-chat",
        messages: apiMessages,
        temperature: 0.7,
        max_tokens: 1200
      }),
      signal: controller.signal
    }).finally(() => clearTimeout(timeoutId));

    const data = await response.json();
    if (!response.ok) {
      if (response.status === 402) return res.status(402).json({ error: "系统额度不足，请联系管理员充值。" });
      return res.status(response.status).json({ error: data?.error?.message || "AI 服务暂时无法回应。" });
    }

    const answer = (data?.choices?.[0]?.message?.content || "").trim();
    res.json({ answer: answer || "暂时未能生成答案。" });

  } catch (err) {
    console.error("Coffee advice error:", err);
    if (!res.headersSent) {
      res.status(500).json({ error: "服务器连线失败，请稍后再试。" });
    }
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Coffee IQ 已启动：http://localhost:${port}`));