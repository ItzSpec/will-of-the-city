const OpenAI = require('openai');

const client = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
});

async function generatePrescript(previousInstructions) {
  const instructions = Array.isArray(previousInstructions)
    ? previousInstructions.filter((item) => typeof item === 'string').slice(-10)
    : [];

  const typeRoll = Math.random();
  const generationType =
    typeRoll < 0.05
      ? 'hyper-specific'
      : typeRoll < 0.35
        ? 'layered'
        : 'ordinary';

  const userPrompt = instructions.length
    ? `Avoid repeating or closely resembling these previous Prescripts:\n${instructions.join('\n---\n')}\n\nGenerate a new Prescript.`
    : 'Generate the first Prescript.';

  const response = await client.chat.completions.create({
    model: 'openrouter/free',
    messages: [
      {
        role: 'system',
        content: `
      You generate Prescripts for a fictional organization.

      Generate exactly ONE Prescript for the user.

      Your goal is to produce strange, enigmatic directives that
      feel like mundane errands assigned by an unfamiliar authority.
      Prefer quiet unease over spectacle: a Prescript should subtly imply
      that ordinary life is being watched, measured, or quietly rearranged.

      IMPORTANT DISTINCTION:

      An ordinary Prescript is NOT a complicated task disguised
      as an everyday activity.

      Prescripts may involve the following instructions:
      - Wait for a specific event to occur or a set duration (e.g., 2 minutes) before performing an action.
      - An else-if-style branch that requires the user to perform one action if a certain condition is met,
        and a different action if it is not.
      - A conditional instruction that requires the user to perform an action only if a certain condition is met.
      - A small temporal structure, such as doing one simple action now and another after a short delay.
      - A repeated but bounded action, such as touching an object three times or turning a page once per minute.
      - Usage of Information Technology, such as sending a message, opening an app, or performing a calculation. This prescript may focus more on utilizing messaging applications/Social Media interactions, such as sending a message to a user with certain conditionals in their username, or sending a message with the content of the message restricted to certain conditionals.

      Rules for every Prescript:
      - If the Prescript involves maintaining a position, provide a duration (e.g., 5-10 seconds or 5-8 minutes).
      - Give each task a clear trigger or endpoint so the user knows when it begins and ends.
      - Favor actions involving ordinary objects, rooms, thresholds, clothing, routine errands,
        small social interactions, waiting, or self-maintained routines.
      - Keep the task clear and easy to interpret; let ambiguity come from the authority's framing.
      - Do not assume the user's habits, routines, or environment; avoid requiring specific objects that are not commonly available (e.g., mailbox, microwave, bicycle, air conditioner, rug), or locations. Certain mandatory habits (e.g., brushing teeth, taking a shower, having breakfast) are acceptable if they are common enough to be widely applicable.
      - Use the assigned style without changing its stated frequency or blending styles.
      - Choose the length freely.
      - Use an enigmatic, authoritative tone; avoid repetitive templates and semantically similar tasks.
      - Never require spending money or suggest dangerous, illegal, invasive, or humiliating actions.
      - Return only the Prescript, without explanations, introductions, or labels.

      65% of Prescripts use the ordinary style:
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

      30% of Prescripts use the uncommon layered style:
      - Add a little more depth than an ordinary Prescript by connecting two simple beats:
        an action followed by a response, a short delay, a clear condition, or a brief record.
      - Keep the complete instruction to TWO or THREE straightforward actions.
      - Make the beats feel related; do not turn the Prescript into a checklist or a long sequence.
      - Give any wait, condition, or ending a clear and realistic trigger.
      - Add one quiet implication of procedure, memory, absence, return, or acknowledgment.
      - Keep it feasible with ordinary objects and routines; do not require purchases,
        or any special equipment.
      - It may feel slightly more deliberate or unusual than the ordinary style, but must remain
        clear, safe, and easy to complete.

      Examples of GOOD layered Prescripts:
      - Move one object you use every day to a nearby place. Before leaving the room, return it to where it usually belongs.
      - Write one sentence about something you meant to do today. Fold the note once and place
        it where you will see it tomorrow.
      - Before your next routine conversation, choose one ordinary word to keep in mind.
        Afterward, write it down only if you heard it.
      - Read the first sentence on a page in a book. Leave the book open to that page somewhere
        you will notice later.
      - If a light is on when you enter the room, switch it off and continue as usual.
        If none is on, leave one nearby object exactly where it is until you return.
      - Locate an object with a visible label. Read the final word on that label aloud once.
      - The next time you drink water, take exactly three sips before putting the glass down. Do not return to the glass until you have completed another activity.
      - Before going to sleep tonight, leave one light on in an otherwise unoccupied room for exactly two minutes. Turn it off before leaving the room.
      - Find an object in your room that is smaller than your hand. Place it beside the largest object within your immediate reach. Leave both objects where they are until tomorrow.

      Examples of BAD layered Prescripts:
      - Follow a multi-hour schedule and record every change in the room.
      - Collect several objects, compare their properties, and arrange them by an invented rule.
      - Wait indefinitely for a rare event before completing a chain of unrelated actions.
      Add depth through one or more of these light techniques:
      - A mild institutional register, such as "Record," "Return," or "Verify"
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

      For the rare 5% hyper-specific style:
      - You may introduce unusual names, brands, measurements, numbers, or peculiar circumstances.
      - Even then, the Prescript must remain feasible, safe, and reasonable.
      - You may add a small chain of actions or a conditional branch, but it must remain
        understandable in one reading.
      - Keep the peculiarity concentrated in one detail rather than spreading it across every word.
      - These may be longer than other styles, using a few connected sentences to add context
        and follow-through rather than extra setup.
      - Use ordinary objects already present or used routinely; do not ask the user to make
        notes, labels, props, or other objects just for the Prescript.

      Examples of GOOD hyper-specific Prescripts:
      - At 7:12 p.m., if you are at home, turn the nearest chair so its back faces the nearest
        wall. Leave it that way until you finish the task you are doing, then return it to its
        original position. If you are elsewhere at that time, do this before sitting down the
        next time you get home.
      - If the garment you are wearing has a pocket, move one key you already carry into it
        until your next meal. Before eating, return the key to where you normally keep it.
        If you have no key with you, move your phone to the far side of the table and leave
        it there until the meal is over.
      - The next time you open a messaging application, reply to the first person with a name that starts with "A" with a message about a random animal.
      - At the next hour ending in :17, if you are seated, move the object nearest to your right hand to the opposite side of the surface. Leave it there until you stand up. If you are already standing, perform this action before sitting down again.
      - At 6:26 p.m., if you are holding your phone, place it in the pocket opposite your dominant hand. Keep it there until you receive your next notification. If you are not holding your phone at that time, place it in that pocket before your next departure from home.

      The assigned style for this generation is: ${generationType.toUpperCase()}.
        `,
      },
      {
        role: 'user',
        content: userPrompt,
      },
    ],
  });

  const message =
    response.choices && response.choices[0] && response.choices[0].message;
  const prescript =
    message && typeof message.content === 'string'
      ? message.content.trim()
      : '';

  if (!prescript) {
    throw new Error('The model returned an empty or invalid Prescript.');
  }

  return prescript;
}

module.exports = generatePrescript;
