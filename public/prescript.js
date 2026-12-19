/*
  Kill them... Kill them all...
            🐰🐈
*/ 
(() => {
  const MIN_INTERVAL_MS = 2 * 60 * 60 * 1000;
  const MAX_INTERVAL_MS = 4 * 60 * 60 * 1000;
  const STORAGE_KEY = "will-of-the-city-prescript";
  const HISTORY_KEY = "will-of-the-city-prescript-history";
  const RESET_MODE_KEY = "will-of-the-city-reset-on-reload";
  const RESET_ON_RELOAD = getResetOnReloadSetting();
  const REVEAL_DURATION_MS = 1300;
  const RECEIVE_BUTTON_REVEAL_DURATION_MS = 1300;
  const RETRY_DELAY_MS = 60 * 1000;
  const TIMER_REFRESH_MS = 60 * 1000;
  const COMPLETION_TEXT = "You've done well, citizen. Hermes is pleased.";
  const SCRAMBLE_SYMBOLS = "▓░█▒01!?<>#%";

  function getResetOnReloadSetting() {
    const params = new URLSearchParams(window.location.search);
    const urlSetting = params.get("reset");

    if (urlSetting === "on" || urlSetting === "off") {
      try {
        localStorage.setItem(
          RESET_MODE_KEY,
          urlSetting === "on" ? "true" : "false"
        );
      } catch (error) {
        console.warn("Could not save the reset preference.", error);
      }

      params.delete("reset");
      const remainingQuery = params.toString();
      const cleanUrl =
        window.location.pathname +
        (remainingQuery ? `?${remainingQuery}` : "") +
        window.location.hash;

      window.history.replaceState(null, "", cleanUrl);
      return urlSetting === "on";
    }

    try {
      return localStorage.getItem(RESET_MODE_KEY) === "true";
    } catch (error) {
      console.warn(
        "Could not read the reset preference; using the default.",
        error
      );
      return false;
    }
  }

  const target = document.getElementById("prescript");
  const markButton = document.getElementById("index-mark");
  const receiveSound = document.getElementById("prescript-audio");
  const notificationSound = document.getElementById("notification-audio");

  if (!target || !markButton || !receiveSound || !notificationSound) {
    console.error(
      "Prescript display, Index control, or audio elements were not found."
    );
    return;
  }

  receiveSound.load();
  notificationSound.load();

  let state = null;
  let persistenceWarning = "";
  let updateTimer = null;
  let isGenerating = false;
  let generationFailure = "";
  let deliveryAnimationTimer = null;

  const label = makeParagraph("prescript-label", "PRESCRIPT");
  const timer = makeParagraph("prescript-timer", "");
  const notice = makeParagraph("prescript-notice", "");
  const receiveButton = document.createElement("button");

  receiveButton.className = "prescript-receive prescript-task";
  receiveButton.type = "button";
  receiveButton.textContent = "- Receive Prescript -";
  target.append(label, receiveButton, timer, notice);

  function makeParagraph(className, text) {
    const paragraph = document.createElement("p");
    paragraph.className = className;
    paragraph.textContent = text;
    return paragraph;
  }

  function randomInterval() {
    return MIN_INTERVAL_MS + Math.floor(
      Math.random() * (MAX_INTERVAL_MS - MIN_INTERVAL_MS + 1)
    );
  }

  function formatTime(milliseconds) {
    const totalMinutes = Math.max(0, Math.ceil(milliseconds / 60000));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  }

  function readHistory() {
    try {
      const saved = JSON.parse(localStorage.getItem(HISTORY_KEY));
      return Array.isArray(saved)
        ? saved.filter(item => typeof item === "string").slice(-10)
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
      localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify(history.slice(-10))
      );
    } catch (error) {
      console.warn("Could not save Prescript history.", error);
    }
  }

  function readSavedState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return null;

      const savedState = JSON.parse(saved);
      const hasValidFlags =
        typeof savedState.completed === "boolean" &&
        (savedState.hidden === undefined ||
          typeof savedState.hidden === "boolean") &&
        (savedState.received === undefined ||
          typeof savedState.received === "boolean");

      if (
        typeof savedState.task === "string" &&
        Number.isFinite(savedState.nextAt) &&
        hasValidFlags
      ) {
        if (savedState.received === undefined) {
          savedState.received = true;
        }

        delete savedState.hidden;
        delete savedState.deadlineMs;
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
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(currentState)
      );
      return true;
    } catch (error) {
      console.warn("Could not save the Prescript state.", error);
      return false;
    }
  }

  function setPersistenceWarning() {
    persistenceWarning = saveState(state)
      ? ""
      : "This Prescript may not be retained after reloading.";
  }

  function scrambleText(text, progress) {
    const characters = [...text];

    return characters.map((character, index) => {
      if (character === " ") return " ";
      if (progress > index / characters.length) return character;

      return SCRAMBLE_SYMBOLS[
        Math.floor(Math.random() * SCRAMBLE_SYMBOLS.length)
      ];
    }).join("");
  }

  function animateText(text, duration) {
    const startedAt = performance.now();

    function revealFrame(now) {
      const progress = Math.min((now - startedAt) / duration, 1);
      receiveButton.textContent = scrambleText(text, progress);

      if (progress < 1) {
        window.requestAnimationFrame(revealFrame);
      } else {
        receiveButton.textContent = text;
      }
    }

    window.requestAnimationFrame(revealFrame);
  }

  function playNotification(
    failureMessage =
      "The Prescript arrived, but its notification sound could not be played."
  ) {
    notificationSound.play().catch((error) => {
      console.warn("Could not play notification.wav.", error);
      notice.textContent = failureMessage;
    });
  }

  function startDeliveryAnimation() {
    if (deliveryAnimationTimer !== null) return;

    let dots = 0;
    receiveButton.textContent = "Delivering your Prescript";

    deliveryAnimationTimer = window.setInterval(() => {
      dots = (dots + 1) % 4;
      receiveButton.textContent =
        `Delivering your Prescript${".".repeat(dots)}`;
    }, 400);
  }

  function stopDeliveryAnimation() {
    if (deliveryAnimationTimer === null) return;

    window.clearInterval(deliveryAnimationTimer);
    deliveryAnimationTimer = null;
  }

  function render(
    currentState,
    reveal = false,
    revealReceiveButton = false
  ) {
    if (!isGenerating) {
      stopDeliveryAnimation();
    }

    target.hidden = false;
    receiveButton.hidden = false;
    timer.hidden = false;
    notice.hidden = false;

    if (isGenerating || generationFailure) {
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

    if (currentState.received) {
      receiveButton.disabled = true;

      const displayedText = currentState.completed
        ? COMPLETION_TEXT
        : currentState.task;

      if (reveal) {
        animateText(displayedText, REVEAL_DURATION_MS);
      } else {
        receiveButton.textContent = displayedText;
      }
    } else {
      receiveButton.disabled = false;

      if (revealReceiveButton) {
        animateText(
          "- Receive Prescript -",
          RECEIVE_BUTTON_REVEAL_DURATION_MS
        );
      } else {
        receiveButton.textContent = "Receive Prescript";
      }
    }

    timer.textContent =
      `Your next Prescript will be delivered in ${formatTime(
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

  async function createPrescript() {
    const response = await fetch("/api/prescript", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        previousInstructions: readHistory()
      })
    });

    if (!response.ok) {
      let detail = "";

      try {
        const errorData = await response.json();
        detail = errorData.error || "";
      } catch {
        // the server did not return a json error body
      }

      throw new Error(
        detail || `Prescript request failed (${response.status}).`
      );
    }

    const data = await response.json();

    if (
      typeof data.prescript !== "string" ||
      !data.prescript.trim()
    ) {
      throw new Error(
        "The Weavers returned an empty or invalid Prescript."
      );
    }

    const task = data.prescript.trim();
    saveToHistory(task);

    return {
      task,
      received: false,
      completed: false,
      nextAt: Date.now() + randomInterval()
    };
  }

  function scheduleNextUpdate() {
    if (!state) return;

    if (updateTimer !== null) {
      window.clearTimeout(updateTimer);
    }

    const delay = Math.max(0, state.nextAt - Date.now());

    updateTimer = window.setTimeout(async () => {
      updateTimer = null;
      await deliverPrescript(false);
    }, Math.min(delay, 2147483647));
  }

  function scheduleRetry(initialDelivery) {
    updateTimer = window.setTimeout(() => {
      updateTimer = null;

      if (initialDelivery) {
        initialize();
      } else if (state) {
        state.nextAt = Date.now();
        scheduleNextUpdate();
      }
    }, RETRY_DELAY_MS);
  }

  async function deliverPrescript(initialDelivery) {
    isGenerating = true;
    generationFailure = "";
    render(state);

    try {
      state = await createPrescript();
      isGenerating = false;
      setPersistenceWarning();
      render(state, false, true);

      playNotification();

      scheduleNextUpdate();
    } catch (error) {
      console.error(
        initialDelivery
          ? "Initial Prescript generation failed."
          : "Could not generate the next Prescript.",
        error
      );

      isGenerating = false;

      generationFailure = initialDelivery
        ? "Prescript delivery is temporarily unavailable. Retrying in one minute..."
        : "Prescript delivery is temporarily unavailable. Retrying shortly...";

      render(state);
      scheduleRetry(initialDelivery);
    }
  }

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

    await deliverPrescript(true);
  }

  // alt + shift + r for toggling  reset-on-reload for debugging
  window.addEventListener("keydown", (event) => {
    if (
      event.altKey &&
      event.shiftKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      event.key.toLowerCase() === "r"
    ) {
      event.preventDefault();

      const nextSetting = !RESET_ON_RELOAD;

      try {
        localStorage.setItem(
          RESET_MODE_KEY,
          String(nextSetting)
        );

        console.info(
          `Reset on reload ${nextSetting ? "ENABLED" : "DISABLED"}. Reloading...`
        );

        window.location.reload();
      } catch (error) {
        console.warn(
          "Could not change the reset preference.",
          error
        );
      }
    }
  });

  receiveButton.addEventListener("click", () => {
    if (!state || state.received) return;

    state.received = true;
    setPersistenceWarning();
    render(state, true);

    receiveSound.play().catch((error) => {
      console.warn("Could not play prescript.wav.", error);
      notice.textContent =
        "The Prescript arrived, but its sound could not be played.";
    });
  });

  markButton.addEventListener("click", () => {
    if (
      !state ||
      !state.received ||
      state.completed
    ) {
      return;
    }

    state.completed = true;
    setPersistenceWarning();
    render(state, true);

    playNotification(
      "Execution recorded, but the notification sound could not be played."
    );
  });

  window.setInterval(() => {
    if (state) {
      render(state);
    }
  }, TIMER_REFRESH_MS);

  initialize();
})();
