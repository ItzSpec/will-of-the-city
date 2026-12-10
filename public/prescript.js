
(() => {
  const MIN_INTERVAL_MS = 2 * 60 * 60 * 1000;
  const MAX_INTERVAL_MS = 4 * 60 * 60 * 1000;
  const STORAGE_KEY = "will-of-the-city-prescript";
  const HISTORY_KEY = "will-of-the-city-prescript-history";
  const RESET_ON_RELOAD = false;
  const REVEAL_DURATION_MS = 1500;
  const RECEIVE_BUTTON_REVEAL_DURATION_MS = 1200;
  const RETRY_DELAY_MS = 60 * 1000;
  const COMPLETION_TEXT = "You did well, citizen.";

  const target = document.getElementById("prescript");
  const markButton = document.getElementById("index-mark");
  const receiveSound = document.getElementById("prescript-audio");
  const notificationSound = document.getElementById("notification-audio");

  if (!target || !markButton || !receiveSound || !notificationSound) {
    console.error("Prescript display, Index control, or audio element was not found.");
    return;
  }

  receiveSound.load();
  notificationSound.load();

  function randomInterval() {
    return MIN_INTERVAL_MS + Math.floor(
      Math.random() * (MAX_INTERVAL_MS - MIN_INTERVAL_MS + 1)
    );
  }

  function readHistory() {
    try {
      const saved = JSON.parse(localStorage.getItem(HISTORY_KEY));
      return Array.isArray(saved)
        ? saved.filter(item => typeof item === "string").slice(-30)
        : [];
    } catch (error) {
      console.warn("Could not read Prescript history.", error);
      return [];
    }
  }

  function saveToHistory(task) {
    try {
      const history = readHistory();
      history.push(task);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(-30)));
    } catch (error) {
      console.warn("Could not save Prescript history.", error);
    }
  }

  async function createPrescript() {
    const response = await fetch("/api/prescript", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ previousInstructions: readHistory() })
    });

    if (!response.ok) {
      let detail = "";

      try {
        const errorData = await response.json();
        detail = errorData.error || "";
      } catch {
        // The server did not return a JSON error body.
      }

      throw new Error(
        detail || `Prescript request failed (${response.status}).`
      );
    }

    const data = await response.json();

    if (typeof data.prescript !== "string" || !data.prescript.trim()) {
      throw new Error("The AI returned an empty or invalid Prescript.");
    }

    const task = data.prescript.trim();
    saveToHistory(task);

    const deadlineMs = Math.random() < 0.08
      ? (5 + Math.floor(Math.random() * 115)) * 60 * 1000
      : null;

    return {
      task,
      deadlineMs,
      hidden: deadlineMs !== null && deadlineMs < MIN_INTERVAL_MS,
      received: false,
      completed: false,
      nextAt: Date.now() + randomInterval()
    };
  }

  function readSavedState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return null;

      const savedState = JSON.parse(saved);

      if (
        typeof savedState.task === "string" &&
        Number.isFinite(savedState.nextAt) &&
        (savedState.deadlineMs === null ||
          Number.isFinite(savedState.deadlineMs)) &&
        typeof savedState.hidden === "boolean" &&
        (savedState.received === undefined ||
          typeof savedState.received === "boolean") &&
        typeof savedState.completed === "boolean"
      ) {
        if (savedState.received === undefined) {
          savedState.received = true;
        }

        return savedState;
      }
    } catch (error) {
      console.warn(
        "Could not read the saved Prescript; starting a fresh one.",
        error
      );
    }

    return null;
  }

  function saveState(currentState) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(currentState));
      return true;
    } catch (error) {
      console.warn("Could not save the Prescript state.", error);
      return false;
    }
  }

  function makeParagraph(className, text) {
    const paragraph = document.createElement("p");
    paragraph.className = className;
    paragraph.textContent = text;
    return paragraph;
  }

  const label = makeParagraph("prescript-label", "PRESCRIPT");
  const timer = makeParagraph("prescript-timer", "");
  const notice = makeParagraph("prescript-notice", "");

  const receiveButton = document.createElement("button");
  receiveButton.className = "prescript-receive prescript-task";
  receiveButton.type = "button";
  receiveButton.textContent = "- Receive Prescript -";

  target.append(label, receiveButton, timer, notice);

  function formatTime(milliseconds) {
    const totalMinutes = Math.max(0, Math.ceil(milliseconds / 60000));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    return hours > 0
      ? `${hours}h ${minutes}m`
      : `${minutes}m`;
  }

  function animateText(text, duration) {
    const startedAt = performance.now();

    function revealFrame(now) {
      const progress = Math.min(
        (now - startedAt) / duration,
        1
      );

      receiveButton.textContent = scrambleText(text, progress);

      if (progress < 1) {
        window.requestAnimationFrame(revealFrame);
      } else {
        receiveButton.textContent = text;
      }
    }

    window.requestAnimationFrame(revealFrame);
  }

  function animateTask(text) {
    animateText(text, REVEAL_DURATION_MS);
  }

  function playNotification(
    failureMessage = "The Prescript arrived, but its notification sound could not be played."
  ) {
    notificationSound.play().catch((error) => {
      console.warn("Could not play notification.wav.", error);
      notice.textContent = failureMessage;
    });
  }

  let state = null;
  let persistenceWarning = "";
  let updateTimer = null;
  let isGenerating = false;
  let generationFailure = "";
  let deliveryAnimationTimer = null;

  function startDeliveryAnimation() {
    if (deliveryAnimationTimer !== null) return;

    let dots = 0;
    receiveButton.textContent = "Delivering your Prescript";
    deliveryAnimationTimer = window.setInterval(() => {
      dots = (dots + 1) % 4;
      receiveButton.textContent = `Delivering your Prescript${".".repeat(dots)}`;
    }, 400);
  }

  function stopDeliveryAnimation() {
    if (deliveryAnimationTimer === null) return;

    window.clearInterval(deliveryAnimationTimer);
    deliveryAnimationTimer = null;
  }

  function render(currentState, reveal = false, revealReceiveButton = false) {
    if (!isGenerating) {
      stopDeliveryAnimation();
    }

    if (isGenerating || generationFailure) {
      target.hidden = false;
      receiveButton.disabled = true;
      if (isGenerating) {
        startDeliveryAnimation();
      } else {
        receiveButton.textContent = "Delivery delayed";
      }
      timer.textContent = "";
      notice.textContent = generationFailure;
      markButton.disabled = true;
      markButton.setAttribute(
        "aria-label",
        isGenerating
          ? "Prescript is being delivered"
          : "Prescript delivery unavailable"
      );
      return;
    }

    if (!currentState) return;

    if (currentState.hidden) {
      target.hidden = true;
      markButton.disabled = true;
      markButton.setAttribute(
        "aria-label",
        "No Prescript available"
      );
      return;
    }

    target.hidden = false;

    if (currentState.received) {
      receiveButton.disabled = true;
      const displayedText = currentState.completed
        ? COMPLETION_TEXT
        : currentState.task;

      if (reveal) {
        animateTask(displayedText);
      } else {
        receiveButton.textContent = displayedText;
      }
    } else {
      receiveButton.disabled = false;
      if (revealReceiveButton) {
        animateText(
          "Receive Prescript",
          RECEIVE_BUTTON_REVEAL_DURATION_MS
        );
      } else {
        receiveButton.textContent = "Receive Prescript";
      }
    }

    timer.textContent =
      `Next Prescript will be delivered in ${formatTime(
        currentState.nextAt - Date.now()
      )}`;

    notice.textContent = currentState.completed
      ? "EXECUTION RECORDED"
      : persistenceWarning;

    markButton.disabled =
      !currentState.received || currentState.completed;

    markButton.setAttribute(
      "aria-label",
      currentState.completed
        ? "Execution recorded"
        : currentState.received
          ? "Mark Prescript as done"
          : "Receive a Prescript first"
    );
  }

  function scheduleNextUpdate() {
    if (!state) return;

    if (updateTimer !== null) {
      window.clearTimeout(updateTimer);
    }

    const delay = Math.max(0, state.nextAt - Date.now());

    updateTimer = window.setTimeout(async () => {
      updateTimer = null;
      isGenerating = true;
      generationFailure = "";
      render(state);

      try {
        state = await createPrescript();
        isGenerating = false;

        persistenceWarning = saveState(state)
          ? ""
          : "This Prescript may not be retained after reloading.";

        render(state, false, true);
        if (!state.hidden) playNotification();
        scheduleNextUpdate();

      } catch (error) {
        console.error(
          "Could not generate the next Prescript.",
          error
        );

        isGenerating = false;
        generationFailure =
          "Prescript delivery is temporarily unavailable. Retrying shortly...";
        render(state);

        updateTimer = window.setTimeout(() => {
          updateTimer = null;

          if (state) {
            state.nextAt = Date.now();
            scheduleNextUpdate();
          }
        }, RETRY_DELAY_MS);
      }
    }, Math.min(delay, 2147483647));
  }

  receiveButton.addEventListener("click", () => {
    if (!state || state.hidden || state.received) return;

    state.received = true;

    if (!saveState(state)) {
      persistenceWarning =
        "This Prescript may not be retained after reloading.";
    }

    render(state, true);

    receiveSound.play().catch((error) => {
      console.warn("Could not play prescript.wav.", error);
      notice.textContent =
        "The Prescript arrived, but its sound could not be played.";
    });
  });

  markButton.addEventListener("click", () => {
    if (!state || state.hidden || !state.received || state.completed) {
      return;
    }

    state.completed = true;

    if (!saveState(state)) {
      persistenceWarning =
        "This Prescript may not be retained after reloading.";
    }

    render(state, true);
    playNotification(
      "Execution recorded, but the notification sound could not be played."
    );
  });

  window.setInterval(() => {
    if (state) render(state);
  }, 60000);

  async function initialize() {
    const savedState = RESET_ON_RELOAD
      ? null
      : readSavedState();

    if (savedState && savedState.nextAt > Date.now()) {
      state = savedState;
      isGenerating = false;
      generationFailure = "";
      render(state);
      scheduleNextUpdate();
      return;
    }

    isGenerating = true;
    generationFailure = "";
    render(state);

    try {
      state = await createPrescript();
      isGenerating = false;

      persistenceWarning = saveState(state)
        ? ""
        : "This Prescript may not be retained after reloading.";

      render(state, false, true);
      if (!state.hidden) playNotification();
      scheduleNextUpdate();

    } catch (error) {
      console.error(
        "Initial Prescript generation failed.",
        error
      );

      isGenerating = false;
      generationFailure =
        "Prescript delivery is temporarily unavailable. Retrying in one minute...";
      render(state);

      updateTimer = window.setTimeout(() => {
        updateTimer = null;
        initialize();
      }, RETRY_DELAY_MS);
    }
  }

  initialize();

  function scrambleText(text, progress) {
    const symbols = "▓░█▒01!?<>#%";
    const characters = [...text];

    return characters.map((char, index) => {
      if (char === " ") return " ";

      const revealPoint = index / characters.length;

      if (progress > revealPoint) {
        return char;
      }

      return symbols[
        Math.floor(Math.random() * symbols.length)
      ];
    }).join("");
  }
})();
