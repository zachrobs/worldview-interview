// Lets the page confirm a passcode works.
const allowed = require("./_auth");
module.exports = (req, res) => {
  if (!allowed(req)) return res.status(401).json({ error: "Wrong passcode" });
  return res.status(200).json({ ok: true });
};
