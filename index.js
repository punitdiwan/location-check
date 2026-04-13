import express from "express";

const app = express();

app.get("/data", async (req, res) => {
  // Simulate slow DB / remote latency
  await new Promise(r => setTimeout(r, 800));

  res.json({
    message: "Hello from Railway (remote API)",
    time: new Date().toISOString()
  });
});

app.listen(3000, () => console.log("Running"));