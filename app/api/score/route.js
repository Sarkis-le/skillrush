import { sqlClient } from "../../../lib/db";
import { verifyTelegramInitData } from "../../../lib/telegram";

export async function POST(req) {
  try {
    const { initData, score } = await req.json();

    const parsedScore = Number(score);
    if (!Number.isFinite(parsedScore) || parsedScore < 0 || parsedScore > 100000) {
      return Response.json({ ok: false, error: "invalid_score" }, { status: 400 });
    }

    const botToken = process.env.BOT_TOKEN;
    const v = verifyTelegramInitData(initData, botToken);
    if (!v.ok) return Response.json({ ok: false, error: v.reason }, { status: 401 });

    const u = v.user;
    if (!u?.id) return Response.json({ ok: false, error: "missing_user" }, { status: 401 });

    const sql = sqlClient();
    await sql`
      INSERT INTO scores (tg_user_id, username, first_name, score)
      VALUES (${u.id}, ${u.username ?? null}, ${u.first_name ?? null}, ${parsedScore})
    `;

    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ ok: false, error: "server_error" }, { status: 500 });
  }
}
