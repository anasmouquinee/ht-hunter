/**
 * Google Apps Script — Email Open-Tracking Pixel & Darija AI Career Agent (Gemini)
 *
 * Setup:
 * 1. Open your Google Sheet > Extensions > Apps Script.
 * 2. Paste this entire script and save (Ctrl+S).
 * 3. Fill in GEMINI_API_KEY below (from https://aistudio.google.com/apikey) so Houda
 *    gets instant smart Darija/French AI answers while her message is logged to the Sheet.
 * 4. (Optional) Fill in TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID or DISCORD_WEBHOOK_URL
 *    to receive instant alerts when a recruiter opens an email or Houda sends a message.
 * 5. Click Deploy > Manage deployments > Edit (✏️) > Version: "New version" > Deploy
 *    (Execute as: "Me", Who has access: "Anyone").
 */

const GEMINI_API_KEY = "";
const TELEGRAM_BOT_TOKEN = "";
const TELEGRAM_CHAT_ID = "";
const DISCORD_WEBHOOK_URL = "";

function notifyChannels(message) {
  if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
    UrlFetchApp.fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text: message }),
      muteHttpExceptions: true,
    });
  }

  if (DISCORD_WEBHOOK_URL) {
    UrlFetchApp.fetch(DISCORD_WEBHOOK_URL, {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify({ content: message }),
      muteHttpExceptions: true,
    });
  }
}

function handleFeedback(params) {
  const category = params.category || "Question / Feedback";
  const userMessage = params.message || "";
  const context = params.context || "";
  const timestamp = new Date();

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName("Feedback Houda");
  if (!sheet) {
    sheet = ss.insertSheet("Feedback Houda");
    sheet.appendRow(["Date / Heure", "Catégorie", "Message de Houda", "Contexte / Offre"]);
  }
  sheet.appendRow([timestamp, category, userMessage, context]);

  const alertText =
    `💬 Nouveau message de Houda !\n` +
    `🏷️ Catégorie : ${category}\n` +
    `📝 Message : ${userMessage}` +
    (context ? `\n🔗 Contexte : ${context}` : "");
  notifyChannels(alertText);
}

function fallbackReply(userMessage, category) {
  const l = (userMessage || "").toLowerCase();
  if (l.includes("entretien") || l.includes("prepar")) {
    return "💡 Rakkzi 3la l-PFE dyalek f LEONI Berrechid (efficience ligne LAD MERGE P2JO PPL), SEWS Cabind o OCP + outils Lean (5S, SMED, VSM, AMDEC).\n✅ L-message dyalek t-sajjel o ghadi n-3awnouk kter!";
  }
  if (l.includes("mdina") || l.includes("beddel") || l.includes("casa") || l.includes("tanger")) {
    return "📍 Wakhha a Houda! Sjelna talabek bach n-beddlou l-mdoun/postes f l-prochaine veille.\n✅ T-sajjel automatiquement!";
  }
  if (category === "Feedback Offres" || l.includes("mnasb")) {
    return "🙏 Chokran 3la l-feedback dyalek a Houda! Sjelna had l-molahada bach n-hsennou l-offres l-jayin.";
  }
  return "✅ Chokran a Houda! L-message dyalek t-sajjel o wsel automatiquement.";
}

function askGemini(userMessage, category) {
  const apiKey = (GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    Logger.log("GEMINI_API_KEY is empty; using fallback reply.");
    return fallbackReply(userMessage, category);
  }

  const promptText =
    "Instructions: You are Houda Tazi's personal Career AI Assistant. " +
    "Profile: Houda Tazi, Ingénieure d'État en Génie Industriel (ENSA El Jadida, 2026, mention Bien). " +
    "Experience: PFE at LEONI Berrechid (amelioration efficience ligne LAD MERGE P2JO PPL), SEWS Cabind Maroc (productivité), OCP El Jadida (bilan matière & goulots). " +
    "Skills: Lean Manufacturing, 5S, SMED, VSM, Kaizen, Supply Chain, Qualité, AMDEC, MSP, IBM ILOG CPLEX, Arena, Python, Excel VBA. " +
    "Reply in warm, clear Moroccan Darija (Latin script, mixed naturally with French industrial terms). " +
    "Keep your answer concise (3 to 6 lines), practical, and helpful. " +
    "End with a short confirmation that her message was saved for the team (e.g., '✅ L-message dyalek t-sajjel!').\n\n" +
    `Catégorie: ${category || "Générale"}\n` +
    `Message de Houda: ${userMessage}`;

  const models = ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash", "gemini-flash-latest"];
  const payload = {
    contents: [
      {
        role: "user",
        parts: [{ text: promptText }],
      },
    ],
    generationConfig: {
      temperature: 0.6,
      maxOutputTokens: 350,
    },
  };

  for (let i = 0; i < models.length; i++) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${models[i]}:generateContent?key=${encodeURIComponent(apiKey)}`;
    try {
      const res = UrlFetchApp.fetch(url, {
        method: "post",
        contentType: "application/json",
        payload: JSON.stringify(payload),
        muteHttpExceptions: true,
      });
      const code = res.getResponseCode();
      const body = res.getContentText();
      if (code === 200) {
        const data = JSON.parse(body);
        const text =
          data &&
          data.candidates &&
          data.candidates[0] &&
          data.candidates[0].content &&
          data.candidates[0].content.parts &&
          data.candidates[0].content.parts[0] &&
          data.candidates[0].content.parts[0].text;
        if (text) {
          return text.trim();
        }
      } else {
        Logger.log("Gemini HTTP " + code + " (" + models[i] + "): " + body);
      }
    } catch (err) {
      Logger.log("Gemini error (" + models[i] + "): " + err);
    }
  }

  return fallbackReply(userMessage, category);
}

function submitFeedbackFromUi(category, message, context) {
  handleFeedback({ category: category, message: message, context: context });
  const reply = askGemini(message, category);
  return { ok: true, reply: reply };
}

function handleTrackingPixel(params) {
  const company = params.company || "Inconnue";
  const title = params.title || "Offre";
  const to = params.to || "";
  const offerId = params.offer_id || "";
  const timestamp = new Date();

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Date / Heure", "Entreprise", "Poste", "Destinataire", "Offer ID"]);
  }
  sheet.appendRow([timestamp, company, title, to, offerId]);

  const message =
    `👀 Email ouvert par un recruteur !\n` +
    `🏢 Entreprise : ${company}\n` +
    `💼 Poste : ${title}\n` +
    `📧 Destinataire : ${to}`;
  notifyChannels(message);
}

function buildAssistantHtml() {
  const selfUrl = ScriptApp.getService().getUrl() || "";
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Espace Houda · Agent Carrière</title>
  <style>
    :root{--bg:#f6f5f2;--card:#ffffff;--subtle:#f0eee9;--line:#e2dfd7;--ink:#18181b;--muted:#52525b;--accent:#0f766e;--accent-h:#115e59}
    *{box-sizing:border-box}
    body{font-family:system-ui,-apple-system,'Segoe UI',sans-serif;background:var(--bg);color:var(--ink);margin:0;padding:20px 16px;line-height:1.55}
    .wrap{max-width:740px;margin:0 auto;display:flex;flex-direction:column;gap:16px}
    .banner{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:18px 20px;box-shadow:0 1px 3px rgba(24,24,27,.06)}
    .banner h1{margin:0 0 6px;font-size:19px;font-weight:700}
    .banner p{margin:0;font-size:14px;line-height:1.6;color:var(--muted)}
    .card{background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:0 1px 3px rgba(24,24,27,.06);overflow:hidden}
    .msgs{padding:18px;display:flex;flex-direction:column;gap:12px;max-height:420px;overflow-y:auto}
    .msg{padding:11px 14px;border-radius:12px;font-size:14px;line-height:1.55;max-width:84%;white-space:pre-line}
    .agent{background:var(--subtle);border:1px solid var(--line);color:var(--ink);align-self:flex-start;border-bottom-left-radius:4px}
    .user{background:var(--accent);color:#fff;align-self:flex-end;border-bottom-right-radius:4px}
    .chips{padding:10px 16px;border-top:1px solid var(--line);background:var(--bg);display:flex;flex-wrap:wrap;gap:8px}
    .chip{background:var(--card);border:1px solid var(--line);color:var(--ink);border-radius:8px;min-height:36px;padding:6px 12px;font-size:13px;font-weight:500;cursor:pointer}
    .chip:hover{border-color:var(--accent);background:#f0fdfa}
    form{padding:14px 16px;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:10px;background:var(--card)}
    .row{display:flex;gap:10px;align-items:flex-end}
    textarea{flex:1;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:10px 12px;font-family:inherit;font-size:14px;resize:none;min-height:44px}
    textarea:focus{outline:2px solid var(--accent);outline-offset:1px;border-color:transparent}
    select{background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:8px;min-height:36px;padding:6px 10px;font-size:13px}
    button[type=submit]{background:var(--accent);color:#fff;border:none;border-radius:10px;min-height:44px;padding:0 20px;font-weight:600;font-size:14px;cursor:pointer}
    button[type=submit]:hover{background:var(--accent-h)}
    .st{font-size:12.5px;color:var(--muted)}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="banner">
      <h1>Chno hiya had l-blassa? (Espace dyal Houda)</h1>
      <p>Merhba bik a Houda. Hna tqedri tehder m3a l-Agent li kayqelleb lik 3la l-khedma kolla nhar f Génie Industriel: 3ti ra2yek f l-offres, sewli 3la entretien wla charika, wla t-talbi tbeddli l-mdoun wla les postes.</p>
    </div>
    <div class="card">
      <div id="msgs" class="msgs"></div>
      <div class="chips">
        <button type="button" class="chip" data-cat="Question Entretien" data-txt="Kifach n-préparer l-entretien f Génie Industriel?">Préparation entretien</button>
        <button type="button" class="chip" data-cat="Changement Critères" data-txt="Bghit n-beddel l-mdina wla les postes">Beddel l-mdina / poste</button>
        <button type="button" class="chip" data-cat="Feedback Offres" data-txt="Had l-offres dyal l-youm ma mnasbinch">Offres ma mnasbinch</button>
      </div>
      <form id="f">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <select id="cat" aria-label="Catégorie">
            <option value="Question Générale">Sou2al (Question)</option>
            <option value="Feedback Offres">Ra2yi f l-offres</option>
            <option value="Changement Critères">Beddel mdina / poste</option>
            <option value="Question Entretien">Préparation entretien</option>
          </select>
          <span id="st" class="st">Prêt</span>
        </div>
        <div class="row">
          <textarea id="inp" rows="2" placeholder="Kteb hna b Darija wla b Français..." required></textarea>
          <button type="submit">Sift</button>
        </div>
      </form>
    </div>
  </div>
  <script>
    const SELF_URL = ${JSON.stringify(selfUrl)};
    const msgs = document.getElementById("msgs"), f = document.getElementById("f"), inp = document.getElementById("inp"), cat = document.getElementById("cat"), st = document.getElementById("st");
    function add(cls, txt){const d=document.createElement("div");d.className="msg "+cls;d.textContent=txt;msgs.appendChild(d);msgs.scrollTop=msgs.scrollHeight;return d;}
    add("agent","Salam Houda! Ana l-Agent dyalek dyal l-khedma. Sewlini 3la ay entretien, charika, wla 3tini ra2yek f l-offres b Darija wla b Français.");
    function send(txt){
      const t=txt.trim(); if(!t) return;
      add("user",t); inp.value=""; st.textContent="Envoi en cours...";
      const typing=add("agent","Kaykteb l-jawab...");
      const q=new URLSearchParams({action:"feedback",category:cat.value,message:t,context:"Email Digest Assistant"});
      const controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),12000);
      fetch(SELF_URL+"?"+q.toString(),{signal:controller.signal})
        .then(r=>r.json())
        .then(res=>{
          clearTimeout(timer);
          typing.textContent=(res&&res.reply)?res.reply:"Chokran a Houda! L-message dyalek t-sajjel.";
          st.textContent="T-sajjel o wsel";
        })
        .catch(()=>{
          clearTimeout(timer);
          typing.textContent="Chokran a Houda! L-message dyalek t-sajjel.";
          st.textContent="T-sajjel";
        });
    }
    f.addEventListener("submit",e=>{e.preventDefault();send(inp.value);});
    inp.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send(inp.value);}});
    document.querySelectorAll(".chip").forEach(b=>b.addEventListener("click",()=>{cat.value=b.dataset.cat;send(b.dataset.txt);}));
  </script>
</body>
</html>`;
}

function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    if (params.action === "assistant") {
      return HtmlService.createHtmlOutput(buildAssistantHtml())
        .setTitle("Agent Carrière · Houda Tazi")
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
    }
    if (params.action === "feedback") {
      handleFeedback(params);
      const reply = askGemini(params.message || "", params.category || "");
      return ContentService.createTextOutput(JSON.stringify({ ok: true, reply: reply }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    handleTrackingPixel(params);
  } catch (err) {
    Logger.log(err);
  }

  return ContentService.createTextOutput("")
    .setMimeType(ContentService.MimeType.TEXT);
}
