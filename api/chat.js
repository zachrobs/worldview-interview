// Sends one prompt to Claude and returns the reply. Needs a valid passcode.
const allowed = require("./_auth");
module.exports = async (req, res) => {
  if (!allowed(req)) {
    return res.status(401).json({ error: "Wrong passcode" });
  }
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Use POST" });
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: "ANTHROPIC_API_KEY is not set in Vercel" });
  }
  const body = req.body || {};
  const prompt = body.prompt;
  if (typeof prompt !== "string" || !prompt || prompt.length > 80000) {
    return res.status(400).json({ error: "Bad request" });
  }
  const maxTokens = Math.min(Math.max(parseInt(body.max_tokens, 10) || 2500, 500), 8000);
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
        max_tokens: maxTokens,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    const data = await r.json();
    if (!r.ok) {
      const msg = (data && data.error && data.error.message) || "Claude API error";
      return res.status(502).json({ error: msg });
    }
    const text = (data.content || [])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");
    return res.status(200).json({ text });
  } catch (e) {
    return res.status(502).json({ error: "Could not reach Claude" });
  }
};
