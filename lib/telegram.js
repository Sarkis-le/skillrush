import crypto from "crypto";

export function verifyTelegramInitData(initData, botToken, maxAgeSeconds = 24 * 60 * 60) {
  if (!initData || !botToken) return { ok: false, reason: "missing_initData_or_token" };

  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return { ok: false, reason: "missing_hash" };

  const pairs = [];
  params.forEach((value, key) => {
    if (key !== "hash") pairs.push(`${key}=${value}`);
  });
  pairs.sort();
  const dataCheckString = pairs.join("\n");

  const secretKey = crypto.createHmac("sha256", "WebAppData").update(botToken).digest();
  const computedHash = crypto.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");

  if (computedHash !== hash) return { ok: false, reason: "bad_hash" };

  const authDateStr = params.get("auth_date");
  if (authDateStr) {
    const authDate = parseInt(authDateStr, 10);
    const now = Math.floor(Date.now() / 1000);
    if (Number.isFinite(authDate) && now - authDate > maxAgeSeconds) {
      return { ok: false, reason: "expired_initData" };
    }
  }

  let user = null;
  const userStr = params.get("user");
  if (userStr) {
    try { user = JSON.parse(userStr); } catch { user = null; }
  }

  return { ok: true, user };
}
