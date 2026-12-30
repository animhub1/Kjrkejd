// Tek hedef adres. İstemciden URL veya matchId alınmaz.
const TARGET = 'https://www.fotmob.com/api/data/matchDetails?matchId=5795589';
const REFERER = 'https://www.fotmob.com/tr/matches/arsenal-vs-fulham/37l643';

// FotMob'un size verdiği kimlik bilgisi Vercel ortam değişkeninden okunur.
function partnerHeaders() {
  const name = process.env.FOTMOB_AUTH_HEADER_NAME;
  const value = process.env.FOTMOB_AUTH_HEADER_VALUE;
  return name && value ? { [name]: value } : {};
}

function explain(status) {
  if (status >= 200 && status < 300) return null;
  if (status >= 300 && status < 400) return 'Yönlendirme döndü, takip edilmedi.';
  if (status === 401 || status === 403)
    return 'Erişim reddedildi: kimlik bilgisi eksik veya geçersiz olabilir, ya da sunucu IP’si engellenmiş olabilir.';
  if (status === 404) return 'Kaynak bulunamadı.';
  if (status === 429) return 'İstek sınırı aşıldı.';
  if (status >= 500) return 'FotMob sunucu hatası.';
  return 'İstek reddedildi.';
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, reason: 'Yalnızca GET desteklenir.' });
  }

  const auth = partnerHeaders();
  const authConfigured = Object.keys(auth).length > 0;
  const started = Date.now();

  try {
    const upstream = await fetch(TARGET, {
      headers: { Accept: 'application/json', Referer: REFERER, ...auth },
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
    });

    const text = await upstream.text();
    let body = text;
    let isJson = false;
    try {
      body = JSON.parse(text);
      isJson = true;
    } catch {}

    const ok = upstream.ok && isJson;
    if (ok) res.setHeader('Cache-Control', 's-maxage=30');

    const httpStatus = ok ? 200 : upstream.ok ? 502 : upstream.status || 502;

    return res.status(httpStatus).json({
      ok,
      status: upstream.status,
      statusText: upstream.statusText,
      reason: upstream.ok && !isJson ? 'Yanıt JSON değil.' : explain(upstream.status),
      contentType: upstream.headers.get('content-type'),
      authConfigured,
      durationMs: Date.now() - started,
      body,
    });
  } catch (error) {
    const timeout = error.name === 'TimeoutError';
    return res.status(timeout ? 504 : 502).json({
      ok: false,
      status: null,
      reason: timeout ? 'FotMob 8 saniyede yanıt vermedi.' : 'FotMob’a bağlanılamadı.',
      detail: [error.message, error.cause?.code].filter(Boolean).join(' / '),
      authConfigured,
      durationMs: Date.now() - started,
      body: null,
    });
  }
}
