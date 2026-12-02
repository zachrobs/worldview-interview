// Shared passcode check. APP_PASSCODE can hold one passcode or several separated by commas.
module.exports = function allowed(req) {
  const raw = process.env.APP_PASSCODE || "";
  const list = raw.split(",").map((s) => s.trim()).filter(Boolean);
  const given = String(req.headers["x-passcode"] || "");
  return list.length > 0 && list.includes(given);
};
