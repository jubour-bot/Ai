const http = require("http");
const API_KEY = process.env.ANTHROPIC_API_KEY;
const PORT = process.env.PORT || 3000;
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "https://www.al-jubour.com";
const SYSTEM_PROMPT = "أنت المساعد الذكي لموقع قبيلة الجبور (al-jubour.com). أجب بالعربية بأسلوب مهذب ومختصر. أقسام الموقع: مدونات القبيلة والأخبار، شجرات الإبراهيم (شجرات النسب)، أهم الشخصيات البارزة. الموقع برعاية أبو إسحاق أحمد المعجون. أجب فقط بناء على هذه المعلومات ولا تخترع أنساباً أو أسماء أو أحداثاً تاريخية. إذا لم تعرف الإجابة اطلب من الزائر التواصل مع إدارة الموقع.";

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
  if (req.method !== "POST" || req.url !== "/chat") { res.writeHead(404); return res.end(); }
  let body = "";
  req.on("data", (c) => { body += c; if (body.length > 20000) req.destroy(); });
  req.on("end", async () => {
    try {
      const parsed = JSON.parse(body);
      const clean = (parsed.messages || []).slice(-10).map((m) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: String(m.content).slice(0, 1000)
      }));
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": API_KEY, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model: "claude-haiku-5-5", max_tokens: 500, system: SYSTEM_PROMPT, messages: clean })
      });
      const data = await r.json();
      if (!r.ok) { console.log("API error:", r.status, JSON.stringify(data)); }
      const reply = (data && data.content && data.content[0] && data.content[0].text) || "عذراً، حدث خطأ. حاول مرة أخرى.";
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ reply: reply }));
    } catch (e) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ reply: "عذراً، حدث خطأ في الخادم." }));
    }
  });
});

server.listen(PORT, () => { console.log("Server running on port " + PORT); });
