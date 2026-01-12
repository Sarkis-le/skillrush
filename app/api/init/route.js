import { sqlClient } from "../../../lib/db";

export async function GET() {
  const sql = sqlClient();

  await sql`
    CREATE TABLE IF NOT EXISTS scores (
      id BIGSERIAL PRIMARY KEY,
      tg_user_id BIGINT NOT NULL,
      username TEXT,
      first_name TEXT,
      score INT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`CREATE INDEX IF NOT EXISTS idx_scores_created_at ON scores(created_at);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_scores_user ON scores(tg_user_id);`;

  return Response.json({ ok: true });
}
