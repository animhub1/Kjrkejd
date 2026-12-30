module.exports = async (req, res) => {
  // Sadece GET isteğine izin ver
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({
      success: false,
      error: "Method not allowed"
    });
  }

  const REQUEST_URL =
    "https://www.fotmob.com/api/data/matchDetails?matchId=5795589";

  const REFERER =
    "https://www.fotmob.com/tr/matches/arsenal-vs-fulham/37l643";

  try {
    const response = await fetch(REQUEST_URL, {
      method: "GET",
      headers: {
        "Accept": "application/json, text/plain, */*",
        "Referer": REFERER,
        "Origin": "https://www.fotmob.com",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
      }
    });

    const data = await response.text();

    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");

    if (!response.ok) {
      return res.status(response.status).json({
        success: false,
        status: response.status,
        error: "FotMob API isteği başarısız",
        response: data.slice(0, 3000)
      });
    }

    return res.status(200).send(data);

  } catch (error) {
    return res.status(502).json({
      success: false,
      error: error.message
    });
  }
};
