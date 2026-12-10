
require("dotenv").config();

const express = require("express");
const OpenAI = require("openai");

const app = express();
const PORT = 3000;

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY
});

app.use(express.json());
app.use(express.static("."));

app.get("/api/status", (req, res) => {
  res.json({
    status: "online",
    message: "Prescript backend is operational."
  });
});

app.post("/api/prescript", async (req, res) => {
  try {
    const previousInstructions = Array.isArray(req.body.previousInstructions)
      ? req.body.previousInstructions
          .filter(item => typeof item === "string")
          .slice(-30)
      : [];

    // Hyper-specific instructions should be uncommon.
    const isSpecific = Math.random() < 0.05;

    const response = await client.responses.create({
      model: "openrouter/free",
      instructions: `
        You generate Prescripts for a fictional organization called the Index.

        Generate exactly ONE instruction for the user.

        Your goal is to produce strange, enigmatic directives that
        feel like mundane errands assigned by an unfamiliar authority.

        IMPORTANT DISTINCTION:

        An ordinary instruction is NOT a complicated task disguised
        as an everyday activity.

        95% of instructions must follow these rules:
        - Give the user ONE simple, straightforward action.
        - The action should be immediately understandable.
        - It should require little or no preparation.
        - It should be possible in almost any ordinary environment.
        - It should not depend on a particular event happening.
        - It should not require waiting for something specific.
        - It should not require counting, measuring, timing,
          tracking, or monitoring anything.
        - It should not contain multiple sequential steps.
        - It should not impose arbitrary numerical conditions.
        - It should not require finding particular objects,
          people, sounds, locations, or circumstances.
        - Avoid elaborate sensory experiments and complicated
          observation exercises.

        Examples of GOOD ordinary Prescripts:
        - Arrange three objects on your desk in a different order.
        - Write down one thing you have been postponing.
        - Drink a glass of water.
        - Open a book and read one page.
        - Put away something you no longer need.
        - Look at an ordinary object near you.

        Examples of BAD ordinary Prescripts:
        - Listen for an unfamiliar sound and count how long it lasts.
        - Observe an object for thirty seconds and record its changes.
        - Find an object of a particular size and compare it with
          another object.
        - Wait for a particular event before performing an action.

        For the rare 5% specific instructions:
        - You may introduce unusual names, brands, measurements,
          numbers, or peculiar circumstances.
        - Even then, the instruction must remain feasible,
          safe, and reasonable.

        For all instructions:
        - Choose the length freely.
        - Use an enigmatic, authoritative tone.
        - Be creative without making tasks unnecessarily elaborate.
        - Avoid repetitive templates and semantically similar tasks.
        - Never require spending money.
        - Never suggest dangerous, illegal, invasive, or humiliating actions.
        - Return only the Prescript itself.
        - Do not include explanations, introductions, or labels.

        For this generation, hyper-specificity is ${
          isSpecific ? "PERMITTED" : "NOT PERMITTED"
        }.

      `,
      input: previousInstructions.length
        ? `Avoid repeating or closely resembling these previous Prescripts:\n${previousInstructions.join("\n---\n")}\n\nGenerate a new Prescript.`
        : "Generate the first Prescript."
    });

    const prescript = response.output_text.trim();

    if (!prescript) {
      throw new Error("The AI returned an empty Prescript.");
    }

    res.json({ prescript });

  } catch (error) {
    console.error("Prescript generation failed:", error.message);
    res.status(500).json({
      error: "Unable to generate a Prescript."
    });
  }
});

app.listen(PORT, () => {
  console.log(`Prescript server running at http://localhost:${PORT}`);
});
