const express = require("express");
const path = require("path");

const app = express();
app.use(express.json({ limit: "20kb" }));
app.use(express.static(__dirname));

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "Jarvis AI" });
});

app.post("/chat", async (req, res) => {
  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  if (!message) return res.status(400).json({ error: "Message is required" });
  if (message.length > 4000) return res.status(413).json({ error: "Message is too long" });

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: "Server setup incomplete: OPENAI_API_KEY is not configured." });

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [
          { role: "system", content: "तुम Jarvis हो। रोहित के निजी AI सहायक की तरह सरल, स्पष्ट हिंदी में जवाब दो। सुरक्षित और उपयोगी सहायता दो।" },
          { role: "user", content: message }
        ],
        temperature: 0.7,
        max_tokens: 500
      }),
      signal: AbortSignal.timeout(30000)
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("OpenAI API error:", response.status, data?.error?.type || "unknown");
      return res.status(502).json({ error: "AI सेवा से जवाब नहीं मिला। सर्वर सेटिंग जाँचें।" });
    }

    const reply = data.choices?.[0]?.message?.content?.trim();
    if (!reply) return res.status(502).json({ error: "AI ने खाली जवाब दिया।" });
    res.json({ reply });
  } catch (error) {
    console.error("Jarvis chat error:", error.name);
    res.status(504).json({ error: "जवाब आने में समय लग गया। कृपया दोबारा कोशिश करें।" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => console.log("Jarvis server running on port " + PORT));
