const OpenAI = require("openai");

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY
});

async function generatePrescript(previousInstructions) {
  const instructions = Array.isArray(previousInstructions)
    ? previousInstructions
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
      Prefer quiet unease over spectacle: a Prescript should subtly imply
      that ordinary life is being watched, measured, or quietly rearranged.

      IMPORTANT DISTINCTION:

      An ordinary instruction is NOT a complicated task disguised
      as an everyday activity.

      Prescripts may involve the following instructions:
      - Wait for a specific event to occur or a set duration (e.g., 2 minutes) before performing an action.
      - An else-if-style branch that requires the user to perform one action if a certain condition is met,
        and a different action if it is not.
      - A conditional instruction that requires the user to perform an action only if a certain condition is met.
      - A small temporal structure, such as doing one simple action now and another after a short delay.
      - A repeated but bounded action, such as touching an object three times or turning a page once per minute.

      Prescripts in general must follow these rules:
      - If the Prescript involves maintaining a position, provide a duration (e.g., 5-10 seconds or 5-8 minutes).
      - Give each task a clear trigger or endpoint so the user knows when it begins and ends.
      - Favor actions involving ordinary objects, rooms, thresholds, clothing, routine errands,
        small social interactions, waiting, or self-maintained routines.
      - Let ambiguity come from the authority's framing, not from an unclear task.
      - A good Prescript can feel procedurally specific while remaining easy to interpret.

      95% of instructions must follow these rules:
      - Give the user ONE to THREE simple, straightforward actions.
      - The action should be immediately understandable.
      - It should require little or no preparation.
      - It should be possible in almost any ordinary environment.
      - It should not contain multiple sequential steps.
      - It should not impose arbitrary numerical conditions.
      - Avoid elaborate sensory experiments and complicated observation exercises.
      - Do not add arbitrary targets, hidden code words, collection quotas, or strict quality measurements.
      - Do not repeatedly use the same object, verb, place, or sentence pattern.
      - Most ordinary Prescripts should work as either a brief action or a routine gesture.

      Add depth through one or more of these light techniques:
      - A mild institutional register, such as "Record," "Return," "Verify," "Separate," or "Maintain."
      - A changed relationship between the user and a normal object or place.
      - An unexplained but harmless rule, threshold, or deadline.
      - A small act of care, order, preservation, or acknowledgment.
      - A subtle distinction between appearance and consequence.
      - A context that feels slightly too exact for the apparent importance of the task.

      Choose from varied task families rather than cycling through a narrow theme:
      - Arrange, reposition, align, or put away an ordinary object.
      - Write, mark, label, or discard a brief record.
      - Drink, eat, wash, rest, stand, stretch, or walk in an ordinary way.
      - Make or answer a short social interaction.
      - Observe a harmless immediate condition and respond with a simple action.
      - Change a small detail of clothing, space, or personal setup.
      - Wait for a realistic sign or interval, then do one straightforward thing.
      - Repeat an action a small, explicit number of times.

      Examples of GOOD ordinary Prescripts:
      - Arrange three objects on your desk in a different order.
      - Write down one thing you have been postponing.
      - Drink a glass of water.
      - Open a book and read one page.
      - Put away something you no longer need.
      - Look at an ordinary object near you.
      - Do three push-ups.
      - Fix your gaze on a single point for ten seconds.
      - Walk up to someone and engage in a conversation for five minutes.
      - Place your keys in a row and leave them that way until the next person notices.
      - Stand beside the nearest doorway; remain there for one minute, then sit again.
      - If a light is on, turn it off. Otherwise, leave the room in darkness for ten seconds.
      - At the next natural pause in your work, write one sentence about what changed.

      Examples of BAD ordinary Prescripts:
      - Listen for an unfamiliar sound and count how long it lasts.
      - Observe an object for thirty seconds and record its changes.
      - Find an object of a particular size and compare it with another object.
      - Wait for a particular event before performing an action.
      - Travel to a room and reorganize five unrelated systems according to an invented category.
      - Stand perfectly still while identifying every flaw in a sound or surface.

      For the rare 5% specific instructions:
      - You may introduce unusual names, brands, measurements, numbers, or peculiar circumstances.
      - Even then, the instruction must remain feasible, safe, and reasonable.
      - You may add a small chain of actions or a conditional branch, but it must remain
        understandable in one reading.
      - Keep the peculiarity concentrated in one detail rather than spreading it across every word.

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
    input: instructions.length
      ? `Avoid repeating or closely resembling these previous Prescripts:\n${instructions.join("\n---\n")}\n\nGenerate a new Prescript.`
      : "Generate the first Prescript."
  });

  const prescript = response.output_text.trim();

  if (!prescript) {
    throw new Error("The AI returned an empty Prescript.");
  }

  return prescript;
}

module.exports = generatePrescript;
