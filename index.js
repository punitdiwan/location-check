import http from "http";
import https from "https";

function getIP() {
  return new Promise((resolve, reject) => {
    http.get("http://ifconfig.me/ip", (res) => {
      let data = "";

      res.on("data", chunk => data += chunk);

      res.on("end", () => resolve(data.trim()));
      res.on("error", reject);
    }).on("error", reject);
  });
}

function getGeo(ip) {
  return new Promise((resolve, reject) => {
    https.get(`https://ipinfo.io/${ip}/json`, (res) => {
      let data = "";

      res.on("data", chunk => data += chunk);

      res.on("end", () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });

      res.on("error", reject);
    }).on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const ip = await getIP();
    const geo = await getGeo(ip);

    // ✅ Set cache headers correctly
    res.setHeader(
      "Cache-Control",
      "public, s-max-age=300, max-age=300, stale-while-revalidate=300"
    );

    res.setHeader("Content-Type", "application/json");
    res.setHeader("x-debug", "origin-server");

    res.end(JSON.stringify({
      railway_ip: ip,
      location: geo.city,
      region: geo.region,
      country: geo.country,
      org: geo.org
    }, null, 2));

  } catch (err) {
    console.error(err);

    res.statusCode = 500;
    res.end(JSON.stringify({ error: "Internal Server Error" }));
  }
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, "0.0.0.0", () => {
  console.log("Server running on port", PORT);
});
