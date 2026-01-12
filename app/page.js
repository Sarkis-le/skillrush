"use client";

import { useEffect, useState } from "react";

function getTelegram() {
  if (typeof window === "undefined") return null;
  return window.Telegram?.WebApp || null;
}

async function waitForTelegram(maxMs = 1500) {
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    const tg = getTelegram();
    if (tg) return tg;
    await new Promise((r) => setTimeout(r, 50));
  }
  return null;
}

export default function Home() {
  const [ready, setReady] = useState(false);
  const [isInTelegram, setIsInTelegram] = useState(false);

  const [initData, setInitData] = useState("");
  const [playerName, setPlayerName] = useState("Player");

  const [screen, setScreen] = useState("home"); // home | game | result | leaderboard
  const [lastScore, setLastScore] = useState(0);

  const [period, setPeriod] = useState("daily");
  const [board, setBoard] = useState([]);

  // Init Telegram (attend que window.Telegram.WebApp arrive vraiment)
  useEffect(() => {
    let alive = true;

    (async () => {
      const tg = await waitForTelegram();
      if (!alive) return;

      if (tg) {
        setIsInTelegram(true);

        try {
          tg.ready();
          tg.expand();
        } catch {}

        const data = tg.initData || "";
        setInitData(data);

        const u = tg.initDataUnsafe?.user;
        setPlayerName(u?.username || u?.first_name || "Player");
      } else {
        setIsInTelegram(false);
      }

      setReady(true);
    })();

    return () => {
      alive = false;
    };
  }, []);

  async function submitScore(score) {
    // Hors Telegram : pas d'envoi
    if (!initData) return false;

    try {
      const r = await fetch("/api/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData, score }),
      });
      const j = await r.json();
      return !!j.ok;
    } catch {
      return false;
    }
  }

  async function loadBoard(p) {
    try {
      const r = await fetch(`/api/leaderboard?period=${encodeURIComponent(p)}`);
      const j = await r.json();
      if (j.ok) setBoard(j.rows || []);
    } catch {
      setBoard([]);
    }
  }

  if (!ready) {
    return (
      <div style={{ padding: 16, maxWidth: 520, margin: "0 auto" }}>
        <h1 style={{ marginTop: 8 }}>SkillRush</h1>
        <div style={{ padding: 12, border: "1px solid #ddd", borderRadius: 12, opacity: 0.8 }}>
          Chargement…
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: 16, maxWidth: 520, margin: "0 auto" }}>
      <h1 style={{ marginTop: 8 }}>SkillRush</h1>
      <p style={{ marginTop: 0, opacity: 0.8 }}>
        Jeu de réflexe (60s). Clique seulement quand c’est <b>vert</b>.
      </p>

      {!isInTelegram && (
        <div style={{ padding: 12, border: "1px solid #ccc", borderRadius: 10, marginBottom: 16 }}>
          <b>Mode navigateur</b> : tu peux jouer, mais les scores ne seront envoyés au classement
          que quand tu ouvriras la Mini App dans Telegram.
        </div>
      )}

      {screen === "home" && (
        <>
          <div style={{ padding: 12, borderRadius: 12, border: "1px solid #ddd" }}>
            <div>
              <b>Joueur :</b> {playerName}
            </div>
            <div style={{ marginTop: 8, fontSize: 14, opacity: 0.75 }}>
              +2 si tu tapes vert, -1 si tu tapes rouge. 60 secondes.
            </div>

            {/* Debug léger (tu peux supprimer) */}
            <div style={{ marginTop: 8, fontSize: 12, opacity: 0.5 }}>
              {isInTelegram ? "✅ Telegram détecté" : "🌐 Navigateur"}
              {isInTelegram && initData ? " · initData OK" : ""}
            </div>
          </div>

          <button
            onClick={() => setScreen("game")}
            style={{
              width: "100%",
              marginTop: 14,
              padding: "14px 12px",
              borderRadius: 12,
              border: 0,
              fontWeight: 900,
              cursor: "pointer",
            }}
          >
            🎮 Jouer
          </button>

          <button
            onClick={async () => {
              setScreen("leaderboard");
              setPeriod("daily");
              await loadBoard("daily");
            }}
            style={{
              width: "100%",
              marginTop: 10,
              padding: "12px 12px",
              borderRadius: 12,
              border: "1px solid #ddd",
              background: "transparent",
              fontWeight: 900,
              cursor: "pointer",
            }}
          >
            🏆 Classement
          </button>
        </>
      )}

      {screen === "game" && (
        <Game
          onExit={() => setScreen("home")}
          onFinish={async (score) => {
            setLastScore(score);
            await submitScore(score);
            setScreen("result");
          }}
        />
      )}

      {screen === "result" && (
        <>
          <div style={{ padding: 14, border: "1px solid #ddd", borderRadius: 12 }}>
            <h2 style={{ marginTop: 0 }}>Résultat</h2>
            <div style={{ fontSize: 18 }}>
              Ton score : <b>{lastScore}</b>
            </div>
            <div style={{ marginTop: 8, fontSize: 14, opacity: 0.75 }}>
              {initData ? "Score envoyé ✅" : "Score non envoyé (ouvre dans Telegram pour le classement)."}
            </div>
          </div>

          <button
            onClick={() => setScreen("game")}
            style={{
              width: "100%",
              marginTop: 14,
              padding: "14px 12px",
              borderRadius: 12,
              border: 0,
              fontWeight: 900,
              cursor: "pointer",
            }}
          >
            🔁 Rejouer
          </button>

          <button
            onClick={async () => {
              setScreen("leaderboard");
              await loadBoard(period);
            }}
            style={{
              width: "100%",
              marginTop: 10,
              padding: "12px 12px",
              borderRadius: 12,
              border: "1px solid #ddd",
              background: "transparent",
              fontWeight: 900,
              cursor: "pointer",
            }}
          >
            🏆 Voir le classement
          </button>
        </>
      )}

      {screen === "leaderboard" && (
        <>
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            {["daily", "weekly", "all"].map((p) => (
              <button
                key={p}
                onClick={async () => {
                  setPeriod(p);
                  await loadBoard(p);
                }}
                style={{
                  flex: 1,
                  padding: "10px 8px",
                  borderRadius: 12,
                  border: "1px solid #ddd",
                  background: p === period ? "#000" : "transparent",
                  color: p === period ? "#fff" : "#000",
                  fontWeight: 900,
                  cursor: "pointer",
                }}
              >
                {p === "daily" ? "24h" : p === "weekly" ? "7 jours" : "Global"}
              </button>
            ))}
          </div>

          <div style={{ border: "1px solid #ddd", borderRadius: 12, overflow: "hidden" }}>
            {board.length === 0 ? (
              <div style={{ padding: 12, opacity: 0.75 }}>Aucun score pour l’instant.</div>
            ) : (
              board.map((r, i) => (
                <div
                  key={r.tg_user_id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: 12,
                    borderTop: i === 0 ? "none" : "1px solid #eee",
                  }}
                >
                  <div>
                    <b>#{i + 1}</b> {r.name}
                  </div>
                  <div style={{ fontWeight: 900 }}>{r.best_score}</div>
                </div>
              ))
            )}
          </div>

          <button
            onClick={() => setScreen("home")}
            style={{
              width: "100%",
              marginTop: 12,
              padding: "12px 12px",
              borderRadius: 12,
              border: "1px solid #ddd",
              background: "transparent",
              fontWeight: 900,
              cursor: "pointer",
            }}
          >
            ⬅️ Retour
          </button>
        </>
      )}
    </div>
  );
}

function Game({ onFinish, onExit }) {
  const [timeLeft, setTimeLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [isGreen, setIsGreen] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsGreen((prev) => (Math.random() < 0.35 ? !prev : prev));
    }, 250);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setTimeLeft((x) => x - 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (timeLeft <= 0) onFinish(score);
  }, [timeLeft, score, onFinish]);

  function tap() {
    setScore((s) => s + (isGreen ? 2 : -1));
  }

  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
        <div>
          <b>Temps :</b> {timeLeft}s
        </div>
        <div>
          <b>Score :</b> {score}
        </div>
      </div>

      <div
        onClick={tap}
        style={{
          height: 280,
          borderRadius: 18,
          border: "1px solid #ddd",
          display: "grid",
          placeItems: "center",
          userSelect: "none",
          cursor: "pointer",
        }}
      >
        <div
          style={{
            width: 140,
            height: 140,
            borderRadius: 999,
            background: isGreen ? "green" : "red",
            display: "grid",
            placeItems: "center",
            color: "#fff",
            fontWeight: 900,
            fontSize: 16,
          }}
        >
          TAP
        </div>
      </div>

      <button
        onClick={onExit}
        style={{
          width: "100%",
          marginTop: 12,
          padding: "12px 10px",
          borderRadius: 12,
          border: "1px solid #ddd",
          background: "transparent",
          fontWeight: 900,
          cursor: "pointer",
        }}
      >
        Quitter
      </button>
    </div>
  );
}
