
require("dotenv").config();

const express = require("express");
const prescriptHandler = require("./lib/prescript-handler");
const statusHandler = require("./lib/status-handler");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static("public"));

app.get("/api/status", statusHandler);
app.post("/api/prescript", prescriptHandler);

app.listen(PORT, () => {
  console.log(`Prescript server running at http://localhost:${PORT}`);
});
