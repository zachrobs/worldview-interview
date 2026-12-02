// Researches one candidate on the web and returns notes on stated views and past actions.
const allowed = require("./_auth");

const clean = (s, n) => String(s || "").replace(/[\r\n]+/g, " ").trim().slice(0, n);

module.exports = async (req, res) => {
  if (!allowed(req)) return res.status(401).json({ error: "Wrong passcode" });
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: "ANTHROPIC_API_KEY is not set in Vercel" });
  }
  const body = req.body || {};
  const name = clean(body.name, 120);
  const topics = (Array.isArray(body.topics) ? body.topics : [])
    .slice(0, 30)
    .filter((t) => t && /^T\d\d$/.test(String(t.id)))
    .map((t) => ({ id: String(t.id), name: clean(t.name, 120), scope: clean(t.scope, 400) }));
  if (!name || !topics.length) return res.status(400).json({ error: "Bad request" });

  const list = topics.map((t) => t.id + " " + t.name + " (" + t.scope + ")").join("\n");
  const prompt =
    "Research the public figure described below using web search. The user typed this name, and may have added an office or race.\n" +
    name + "\n\n" +
    "Find their publicly stated positions and their record of past policy actions (votes, bills sponsored or signed, executive actions, appointments, rulings, or budget decisions) on each topic area below. " +
    "Prefer primary sources such as official sites, legislative records, and court records, then reputable news. " +
    "Report only what you find. Never guess and never fill gaps from memory. " +
    "Describe every person by the same neutral standard and do not praise or criticize anyone. " +
    "If several well known people share the name and the entry does not settle which, set ambiguous to true, research the most prominent current officeholder or declared candidate, and say who you chose in note. " +
    "If you cannot find the person, set found to false.\n\n" +
    "Topics\n" + list + "\n\n" +
    "Return only JSON with keys name, office, found, ambiguous, note, topics. name is the person's full name. office is a short title only, such as U.S. Senator for Ohio or Former U.S. President, in no more than 8 words, with no description of their activities, endorsements, or party. " +
    "note is one short sentence about anything the reader should know, such as thin coverage, and may be empty. " +
    "topics is a list of objects with keys id, views, record. views is 1 or 2 plain sentences on their stated position. record is 1 or 2 plain sentences on concrete past actions, with approximate dates where known. " +
    "Use an empty string when you found nothing for that topic. Do not use em dashes, colons, or semicolons in any value.";

  const headers = {
    "content-type": "application/json",
    "x-api-key": process.env.ANTHROPIC_API_KEY,
    "anthropic-version": "2023-06-01",
  };
  const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
  const messages = [{ role: "user", content: prompt }];
  const sources = [];
  const seen = new Set();
  let text = "";
  try {
    for (let i = 0; i < 4; i++) {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers,
        body: JSON.stringify({
          model,
          max_tokens: 4000,
          tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 5 }],
          messages,
        }),
      });
      const data = await r.json();
      if (!r.ok) {
        const msg = (data && data.error && data.error.message) || "Claude API error";
        return res.status(502).json({ error: msg });
      }
      const content = data.content || [];
      for (const b of content) {
        if (b.type === "web_search_tool_result" && Array.isArray(b.content)) {
          for (const x of b.content) {
            if (x && x.url && /^https?:\/\//.test(x.url) && !seen.has(x.url) && sources.length < 10) {
              seen.add(x.url);
              sources.push({ title: clean(x.title, 160) || x.url, url: x.url });
            }
          }
        }
      }
      text = content.filter((b) => b.type === "text").map((b) => b.text).join("");
      if (data.stop_reason === "pause_turn") {
        messages.push({ role: "assistant", content });
        continue;
      }
      break;
    }
    return res.status(200).json({ text, sources });
  } catch (e) {
    return res.status(502).json({ error: "Could not reach Claude" });
  }
};
