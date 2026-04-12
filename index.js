import http from "http";
import https from "https";

// ✅ In-memory cache for geo results
const geoCache = new Map();

// Optional: TTL for cache (10 minutes)
const CACHE_TTL = 10 * 60 * 1000;

function getGeo(ip) {
  return new Promise((resolve, reject) => {
    https.get(`https://ipinfo.io/${ip}/json`, (res) => {
      let data = "";

      res.on("data", chunk => (data += chunk));

      res.on("end", () => {
        try {
          const parsed = JSON.parse(data);
          resolve(parsed);
        } catch (err) {
          reject(err);
        }
      });

      res.on("error", reject);
    }).on("error", reject);
  });
}

// ✅ Cached geo lookup
async function getGeoCached(ip) {
  const now = Date.now();

  if (geoCache.has(ip)) {
    const { data, timestamp } = geoCache.get(ip);

    // Return cached if not expired
    if (now - timestamp < CACHE_TTL) {
      return data;
    }
  }

  // Fetch fresh data
  const geo = await getGeo(ip);

  geoCache.set(ip, {
    data: geo,
    timestamp: now,
  });

  return geo;
}

const server = http.createServer(async (req, res) => {
  try {
    // ✅ Get real client IP (behind CDN / proxy)
    const ip =
      req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
      req.socket.remoteAddress ||
      "unknown";

    // ✅ Get geo (cached)
    const geo = await getGeoCached(ip);

    // ✅ CDN + browser caching
    res.setHeader(
      "Cache-Control",
      "public, s-max-age=600, max-age=300, stale-while-revalidate=600"
    );

    res.setHeader("Content-Type", "application/json");

    // Debug header (to check if origin was hit)
    res.setHeader("x-debug", "origin-server");

    res.end(
      JSON.stringify(
        {
          ip,
          msg: "hello",
          location: geo.city || "N/A",
          region: geo.region || "N/A",
          country: geo.country || "N/A",
          org: geo.org || "N/A",
        },
        null,
        2
      )
    );
  } catch (err) {
    console.error("Error:", err);

    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Internal Server Error" }));
  }
});

// ✅ Start server
const PORT = process.env.PORT || 3000;

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
