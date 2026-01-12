import { sqlClient } from "../../../lib/db";

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const period = (searchParams.get("period") || "daily").toString();

    let whereSql;
    if (period === "daily") whereSql = `created_at >= NOW() - INTERVAL '1 day'`;
    else if (period === "weekly") whereSql = `created_at >= NOW() - INTERVAL '7 days'`;
    else if (period === "all") whereSql = `TRUE`;
    else return Response.json({ ok: false, error: "bad_period" }, { status: 400 });

    const sql = sqlClient();
    const rows = await sql`
      SELECT
        tg_user_id,
        COALESCE(username, first_name, 'Player') AS name,
        MAX(score) AS best_score
      FROM scores
      WHERE ${sql.unsafe(whereSql)}
      GROUP BY tg_user_id, name
      ORDER BY best_score DESC
      LIMIT 50
    `;

    return Response.json({ ok: true, period, rows });
  } catch {
    return Response.json({ ok: false, error: "server_error" }, { status: 500 });
  }
}
