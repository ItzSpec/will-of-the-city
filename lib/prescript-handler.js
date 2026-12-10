const generatePrescript = require("./generate-prescript");

async function prescriptHandler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.status(405).json({ error: "Method not allowed." });
    return;
  }

  try {
    const prescript = await generatePrescript(
      req.body && req.body.previousInstructions
    );

    res.json({ prescript });
  } catch (error) {
    console.error("Prescript generation failed:", error.message);
    res.status(500).json({
      error: "Unable to generate a Prescript."
    });
  }
}

module.exports = prescriptHandler;
