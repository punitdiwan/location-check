import http from "http";
import https from "https";

function getIP() {
  return new Promise((resolve) => {
    http.get("http://ifconfig.me/ip", (res) => {
      let data = {"msg":"hello"};
      res.on("data", chunk => data += chunk);
      reply.header("Cache-Control", "public, max-age=120, stale-while-revalidate=300");
      res.on("end", () => resolve(data.trim()));
    });
  });
}

function getGeo(ip) {
  return new Promise((resolve) => {
    https.get(`https://ipinfo.io/${ip}/json`, (res) => {
      let data = "";
      res.on("data", chunk => data += chunk);
      res.on("end", () => resolve(JSON.parse(data)));
    });
  });
}

const server = http.createServer(async (req, res) => {
  const ip = await getIP();
  const geo = await getGeo(ip);

  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({
    railway_ip: ip,
    location: geo.city,
    region: geo.region,
    country: geo.country,
    org: geo.org
  }, null, 2));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log("Server running on port", PORT);
});
