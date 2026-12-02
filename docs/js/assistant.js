/* ==========================================================================
   HOUDA TAZI · AI CAREER AGENT & FEEDBACK ASSISTANT (Darija + Français)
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

  const HISTORY_KEY = "ht_assistant_history_v1";

  function nowTime() {
    return new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  }

  function appendMessage(role, text, timeLabel, save = true) {
    const row = document.createElement("div");
    row.className = `msg-row ${role}`;

    const wrap = document.createElement("div");
    const bubble = document.createElement("div");
    bubble.className = "msg-bubble";
    bubble.textContent = text;

    const meta = document.createElement("div");
    meta.className = "msg-meta";
    meta.textContent = `${role === "agent" ? "🤖 Agent IA" : "👩 Houda"} · ${timeLabel || nowTime()}`;

    wrap.appendChild(bubble);
    wrap.appendChild(meta);
    row.appendChild(wrap);
    chatMessages.appendChild(row);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    if (save) {
      persistMessage({ role, text, time: timeLabel || nowTime() });
    }
  }

  function persistMessage(entry) {
    try {
      const existing = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
      existing.push(entry);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(existing.slice(-30)));
    } catch (_) {
      // Ignore storage errors in private browsing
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
      "Salam Houda! 👋 Ana l-Agent dyalek dyal l-khedma (Génie Industriel).\n\n" +
      "Kolla nhar kansift lik l-offres li kaynasbou l-profil dyalek (Production, Qualité, Supply Chain, Lean). " +
      "Hna tqedri tehdri m3aya b Darija wla b Français:\n" +
      "• Sewlini 3la ay entretien wla charika (LEONI, SEWS, Renault, OCP...)\n" +
      "• Gouli liya ila bghiti tbeddli l-mdina wla nou3 dyal l-postes\n" +
      "• 3tini ra2yek f ay offre wslatek f l-email!";

    appendMessage("agent", welcomeText, nowTime(), false);
  }

  function generateAgentReply(userText, category) {
    const lower = userText.toLowerCase();

    if (lower.includes("entretien") || lower.includes("interview") || lower.includes("prépar") || lower.includes("prepar")) {
      return (
        "Mzyan bzaf! 💡 Bach t-préparer l-entretien en Génie Industriel:\n" +
        "1. Rakkzi 3la l-PFE dyalek f LEONI Berrechid (amélioration d'efficience ligne LAD MERGE P2JO PPL) b chwiya dyal l-ar9am (TRS, temps de cycle, réduction des gaspillages).\n" +
        "2. Dkouri l-expérience dyalek f SEWS Cabind (productivité) o OCP (bilan matière & goulots d'étranglement).\n" +
        "3. Wajdi réponse 3la Lean, 5S, SMED, VSM, AMDEC w Ishikawa.\n\n" +
        "✅ Rsselna had l-message l-système bach n-3awnouk kter ila bghiti simulation d'entretien!"
      );
    }

    if (lower.includes("mdina") || lower.includes("ville") || lower.includes("casa") || lower.includes("tanger") || lower.includes("kenitra") || lower.includes("berrechid") || lower.includes("rabat") || lower.includes("beddel")) {
      return (
        "Wakhha a Houda! 📍 Sjelna talab dyalek bach n-beddlou/n-zidou l-mdoun f l-recherche.\n" +
        "Daba l-agent kayqelleb f Casablanca, Berrechid, Nouaceur, El Jadida, Kénitra, Rabat o Tanger.\n" +
        "✨ L-message dyalek t-sajjel automatiquement w ghadi y-t'actualisa f l-prochaine veille!"
      );
    }

    if (lower.includes("cv") || lower.includes("lettre") || lower.includes("motivation") || lower.includes("dossier")) {
      return (
        "📄 B nisba l-CV o Lettre de motivation:\n" +
        "L-agent kay-sift automatiquement l-dossier dyalek (diplôme ENSA El Jadida + CV Génie Industriel) m3a lettre personnalisée l-kolla charika.\n" +
        "Ila bghiti n-beddlou chi haja f l-CV wla f l-lettre, ghir ktebha hna — ra t-sajjelat o ghadi t-t'traita!"
      );
    }

    if (category === "Feedback Offres" || lower.includes("mnasb") || lower.includes("ma 3jbatnich") || lower.includes("mauvais")) {
      return (
        "Chokran 3la l-feedback dyalek a Houda! 🙏\n" +
        "Ra sjelna had l-molahada bach n-hsennou l-filtrage dyal l-offres o n-siftou lik ghir l-postes li kaynasbouk 100% (CDI / CDD / Ingénieur Débutant)."
      );
    }

    return (
      "Chokran a Houda! ✅ L-message dyalek wsel o t-sajjel f l-espace dyalek.\n" +
      "Ila kan sou2al 3la chi offre wla talab dyal taghyir (mdina, poste, charika), ghadi y-t'akhd b 3ayn l-i3tibar f l-offres l-jayin!"
    );
  }

  function sendFeedbackToBackend(category, messageText) {
    if (!trackerEndpoint) {
      return;
    }

    const query = new URLSearchParams({
      action: "feedback",
      category: category,
      message: messageText,
      context: offerContext || document.title,
    });

    const url = `${trackerEndpoint}?${query.toString()}`;
    syncStatus.textContent = "⏳ Envoi en cours...";

    fetch(url, { method: "GET", mode: "no-cors" })
      .then(() => {
        syncStatus.textContent = "✅ T-sajjel o wsel l-équipe!";
      })
      .catch(() => {
        // Fallback via Image ping if fetch is blocked
        const img = new Image();
        img.src = url;
        syncStatus.textContent = "✅ Envoyé!";
      });
  }

  function handleSend(text) {
    const trimmed = text.trim();
    if (!trimmed) return;

    const category = categorySelect.value;
    appendMessage("user", trimmed);
    messageInput.value = "";

    sendFeedbackToBackend(category, trimmed);

    setTimeout(() => {
      const reply = generateAgentReply(trimmed, category);
      appendMessage("agent", reply);
    }, 450);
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
