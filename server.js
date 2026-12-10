
require("dotenv").config();

const express = require("express");
const prescriptHandler = require("./lib/prescript-handler");

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static("public"));

app.get("/api/status", (req, res) => {
  res.json({
    status: "online",
    message: "Prescript backend is operational."
  });
});

app.post("/api/prescript", prescriptHandler);

app.listen(PORT, () => {
  console.log(`Prescript server running at http://localhost:${PORT}`);
});
