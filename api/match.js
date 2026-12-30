
const TARGET =
  "https://www.fotmob.com/api/data/matchDetails?matchId=5795589";

const REFERER =
  "https://www.fotmob.com/tr/matches/arsenal-vs-fulham/37l643";

// X-MAS yapılandırması
const XM_CONFIG = {
  SECRET: "8205041eb5732edab4e093d466cea7ec3acef6fb4e6df427a6ddee7c3a43f2a6",
  FOO: "production:bcee4df66dcbdd44eee5b58e6a04db988f1b6687",
  BUILD_TIME: "1798549932930",
  X_MAS: "eyJib2R5Ijp7InVybCI6Ii9hcGkvZGF0YS9tYXRjaERldGFpbHM/bWF0Y2hJZD01Nzk1NTg5IiwiY29kZSI6MTc5ODY2MzA2MDA0MywiZm9vIjoicHJvZHVjdGlvbjpiY2VlNGRmNjZkY2JkZDQ0ZWVlNWI1OGU2YTA0ZGI5ODhmMWI2Njg3IiwiYnVpbGRUaW1lIjoiMTc5ODU0OTkzMjkzMCJ9LCJzaWduYXR1cmUiOiJFRUQ1QTQ0MzQ1NDZGQUNEOTAwMUYwNTRFNTVCNzI4NyJ9"
};

const XM_HEADERS = {
  "x-mas": XM_CONFIG.X_MAS,
  "Accept": "application/json",
  "Referer": REFERER,
  "Origin": "https://www.fotmob.com"
};

function getHeaders() {
  return Object.fromEntries(
    Object.entries(XM_HEADERS).filter(
      ([, value]) => value !== ""
    )
  );
}

function explain(status) {
  if (status >= 200 && status < 300) return null;
  if (status === 401) return "Kimlik doğrulaması başarısız.";
  if (status === 403) return "Erişim reddedildi.";
  if (status === 404) return "Maç bulunamadı.";
  if (status === 429) return "İstek sınırı aşıldı.";
  if (status >= 500) return "FotMob sunucu hatası.";
  return "İstek başarısız.";
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({
      ok: false,
      reason: "Yalnızca GET desteklenir."
    });
  }

  const started = Date.now();

  try {
    const upstream = await fetch(TARGET, {
      method: "GET",
      headers: getHeaders(),
      redirect: "manual",
      signal: AbortSignal.timeout(8000)
    });

    const raw = await upstream.text();

    let body = raw;
    let isJson = false;

    try {
      body = JSON.parse(raw);
      isJson = true;
    } catch {}

    return res.status(upstream.status || 502).json({
      ok: upstream.ok && isJson,
      status: upstream.status,
      reason: explain(upstream.status),
      contentType: upstream.headers.get("content-type"),
      durationMs: Date.now() - started,
      body
    });

  } catch (error) {
    return res.status(
      error.name === "TimeoutError" ? 504 : 502
    ).json({
      ok: false,
      reason: error.message,
      durationMs: Date.now() - started,
      body: null
    });
  }
}
