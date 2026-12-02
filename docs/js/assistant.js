/* ==========================================================================
   HOUDA TAZI · CAREER ASSISTANT (JSONP + Darija + Français)
   ========================================================================== */

(function () {
  "use strict";

  const DEFAULT_TRACKER_ENDPOINT =
    "https://script.google.com/macros/s/AKfycbxuCpMU8GFOxT5tfCEhg5o9U1SEr6Ej6TvxKT0xEAgpKZMKp9kXthaKxPW6HNZ9lgPqow/exec";

  const params = new URLSearchParams(window.location.search);
  const trackerEndpoint = params.get("endpoint") || DEFAULT_TRACKER_ENDPOINT;
  const offerContext = params.get("offer") || "";

  const chatMessages = document.getElementById("chat-messages");
  const chatForm = document.getElementById("chat-form");
  const messageInput = document.getElementById("message-input");
  const categorySelect = document.getElementById("category-select");
  const syncStatus = document.getElementById("sync-status");
  const quickChips = document.querySelectorAll(".chip-btn");

  const HISTORY_KEY = "ht_assistant_history_v3";

  function nowTime() {
    return new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  }

  function appendMessage(role, text, timeLabel, save = true) {
    const row = document.createElement("div");
    row.className = `msg-row ${role}`;

    const bubble = document.createElement("div");
    bubble.className = "msg-bubble";
    bubble.textContent = text;

    const meta = document.createElement("div");
    meta.className = "msg-meta";
    meta.textContent = `${role === "agent" ? "Agent Carrière" : "Houda"} · ${timeLabel || nowTime()}`;

    row.appendChild(bubble);
    row.appendChild(meta);
    chatMessages.appendChild(row);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    if (save) {
      persistMessage({ role, text, time: timeLabel || nowTime() });
    }
    return bubble;
  }

  function persistMessage(entry) {
    try {
      const existing = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
      existing.push(entry);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(existing.slice(-30)));
    } catch (_) {
      // Ignore storage errors
    }
  }

  function loadInitialMessages() {
    let saved = [];
    try {
      saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    } catch (_) {
      saved = [];
    }

    if (saved.length > 0) {
      saved.forEach((m) => appendMessage(m.role, m.text, m.time, false));
      return;
    }

    const welcomeText =
      "Salam Houda! Ana l-Agent dyalek dyal l-khedma (Génie Industriel).\n\n" +
      "Kolla nhar kansift lik l-offres li kaynasbou l-profil dyalek (Production, Qualité, Supply Chain, Lean). " +
      "Hna tqedri tehdri m3aya b Darija wla b Français — sewlini 3la ay entretien, charika, wla 3tini ra2yek f l-offres.";

    appendMessage("agent", welcomeText, nowTime(), false);
  }

  function fallbackReply(userText, category) {
    const lower = userText.toLowerCase();

    if (lower.includes("entretien") || lower.includes("interview") || lower.includes("prépar") || lower.includes("prepar")) {
      return (
        "Bach t-préparer l-entretien en Génie Industriel:\n" +
        "1. Rakkzi 3la l-PFE dyalek f LEONI Berrechid (efficience ligne LAD MERGE P2JO PPL) b l-ar9am (TRS, temps de cycle, réduction des gaspillages).\n" +
        "2. Dkouri l-expérience dyalek f SEWS Cabind (productivité) o OCP (bilan matière & goulots).\n" +
        "3. Wajdi réponse 3la Lean, 5S, SMED, VSM, AMDEC w Ishikawa.\n\n" +
        "L-message dyalek t-sajjel!"
      );
    }

    if (lower.includes("mdina") || lower.includes("ville") || lower.includes("casa") || lower.includes("tanger") || lower.includes("kenitra") || lower.includes("berrechid") || lower.includes("rabat") || lower.includes("beddel")) {
      return (
        "Wakhha a Houda! Sjelna talab dyalek bach n-beddlou l-mdoun/postes f l-prochaine veille. " +
        "Daba l-agent kayqelleb f Casablanca, Berrechid, Nouaceur, El Jadida, Kénitra, Rabat o Tanger."
      );
    }

    if (lower.includes("cv") || lower.includes("lettre") || lower.includes("motivation") || lower.includes("dossier")) {
      return (
        "B nisba l-CV o Lettre de motivation: l-agent kay-sift automatiquement l-dossier dyalek (diplôme ENSA El Jadida + CV Génie Industriel) m3a lettre personnalisée l-kolla charika. " +
        "Ila bghiti chi ta3dil, ghir ktebha hna — ra t-sajjelat."
      );
    }

    if (category === "Feedback Offres" || lower.includes("mnasb") || lower.includes("ma 3jbatnich") || lower.includes("mauvais")) {
      return "Chokran 3la l-feedback dyalek a Houda! Sjelna had l-molahada bach n-hsennou l-filtrage dyal l-offres l-jayin.";
    }

    return "Chokran a Houda! L-message dyalek t-sajjel o wsel automatiquement.";
  }

  function callJsonp(url, onSuccess, onError) {
    const cbName = "__htCb_" + Date.now() + "_" + Math.floor(Math.random() * 10000);
    const script = document.createElement("script");
    let done = false;

    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      cleanup();
      onError();
    }, 15000);

    function cleanup() {
      clearTimeout(timer);
      try {
        delete window[cbName];
      } catch (_) {
        window[cbName] = undefined;
      }
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    }

    window[cbName] = function (data) {
      if (done) return;
      done = true;
      cleanup();
      onSuccess(data);
    };

    script.onerror = function () {
      if (done) return;
      done = true;
      cleanup();
      onError();
    };

    const sep = url.includes("?") ? "&" : "?";
    script.src = `${url}${sep}callback=${encodeURIComponent(cbName)}`;
    document.head.appendChild(script);
  }

  function handleSend(text) {
    const trimmed = text.trim();
    if (!trimmed) return;

    const category = categorySelect.value;
    appendMessage("user", trimmed);
    messageInput.value = "";
    syncStatus.textContent = "Envoi en cours...";

    const typingBubble = appendMessage("agent", "Kaykteb l-jawab...", nowTime(), false);

    const query = new URLSearchParams({
      action: "feedback",
      category: category,
      message: trimmed,
      context: offerContext || document.title,
    });

    callJsonp(
      `${trackerEndpoint}?${query.toString()}`,
      (data) => {
        const reply = (data && data.reply) ? data.reply : fallbackReply(trimmed, category);
        typingBubble.textContent = reply;
        persistMessage({ role: "agent", text: reply, time: nowTime() });
        syncStatus.textContent = "T-sajjel o wsel";
      },
      () => {
        const reply = fallbackReply(trimmed, category);
        typingBubble.textContent = reply;
        persistMessage({ role: "agent", text: reply, time: nowTime() });
        syncStatus.textContent = "T-sajjel";
      }
    );
  }

  chatForm.addEventListener("submit", function (e) {
    e.preventDefault();
    handleSend(messageInput.value);
  });

  messageInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend(messageInput.value);
    }
  });

  quickChips.forEach((btn) => {
    btn.addEventListener("click", function () {
      const presetCategory = btn.getAttribute("data-category");
      const presetText = btn.getAttribute("data-prompt");
      if (presetCategory) {
        categorySelect.value = presetCategory;
      }
      if (presetText) {
        handleSend(presetText);
      }
    });
  });

  loadInitialMessages();
})();
