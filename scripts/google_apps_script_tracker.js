/**
 * Google Apps Script — Email Open-Tracking Pixel & Houda Feedback Receiver
 *
 * Setup (takes ~1 minute):
 * 1. Create a new Google Sheet (e.g., "Email Open Tracker - Houda Tazi").
 * 2. Go to Extensions > Apps Script.
 * 3. Paste this entire script and save.
 * 4. (Optional) Fill in TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID or DISCORD_WEBHOOK_URL below
 *    to receive instant alerts when a recruiter opens an email or Houda sends feedback.
 * 5. Click Deploy > Manage deployments > Edit (or New deployment > Web app).
 *    - Execute as: "Me"
 *    - Who has access: "Anyone"
 * 6. Copy the Web App URL and add it as TRACKING_PIXEL_URL in your .env and GitHub Secrets.
 */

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
  <title>Agent Carrière · Houda Tazi</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:#09090b;color:#f4f4f5;margin:0;padding:16px}
    .wrap{max-width:720px;margin:0 auto;display:flex;flex-direction:column;gap:14px}
    .banner{background:linear-gradient(135deg,rgba(6,182,212,.16),rgba(16,185,129,.12));border:1px solid rgba(6,182,212,.35);border-radius:14px;padding:16px}
    .banner h1{margin:0 0 6px;font-size:19px}
    .banner p{margin:0;font-size:14px;line-height:1.6;color:#e4e4e7}
    .card{background:#121215;border:1px solid rgba(255,255,255,.1);border-radius:14px;overflow:hidden}
    .msgs{padding:16px;display:flex;flex-direction:column;gap:10px;max-height:380px;overflow-y:auto}
    .msg{padding:10px 14px;border-radius:12px;font-size:14px;line-height:1.5;max-width:85%;white-space:pre-line}
    .agent{background:#18181b;border:1px solid rgba(255,255,255,.1);align-self:flex-start}
    .user{background:linear-gradient(135deg,#0284c7,#0d9488);align-self:flex-end}
    .chips{padding:10px 14px;border-top:1px solid rgba(255,255,255,.1);display:flex;flex-wrap:wrap;gap:6px}
    .chip{background:#18181b;border:1px solid rgba(255,255,255,.12);color:#e4e4e7;border-radius:999px;padding:6px 11px;font-size:12px;cursor:pointer}
    form{padding:12px 14px;border-top:1px solid rgba(255,255,255,.1);display:flex;flex-direction:column;gap:8px;background:#18181b}
    .row{display:flex;gap:8px}
    textarea{flex:1;background:#09090b;color:#fff;border:1px solid rgba(255,255,255,.15);border-radius:10px;padding:10px;font-family:inherit;font-size:14px;resize:none}
    select{background:#09090b;color:#e4e4e7;border:1px solid rgba(255,255,255,.15);border-radius:8px;padding:5px 8px;font-size:12px}
    button[type=submit]{background:linear-gradient(135deg,#06b6d4,#10b981);color:#09090b;border:none;border-radius:10px;padding:10px 18px;font-weight:700;cursor:pointer}
    .st{font-size:12px;color:#a1a1aa}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="banner">
      <h1>🇲🇦 Chno hiya had l-blassa? (Espace dyal Houda)</h1>
      <p>Merhba bik a Houda! Hna tqedri <strong>tehder m3a l-Agent IA</strong> li kayqelleb lik 3la l-khedma kolla nhar f Génie Industriel: 3ti ra2yek f l-offres, sewli 3la entretien wla charika, wla t-talbi tbeddli l-mdoun wla les postes!</p>
    </div>
    <div class="card">
      <div id="msgs" class="msgs"></div>
      <div class="chips">
        <button type="button" class="chip" data-cat="Question Entretien" data-txt="Kifach n-préparer l-entretien f Génie Industriel?">🎤 Préparation entretien</button>
        <button type="button" class="chip" data-cat="Changement Critères" data-txt="Bghit n-beddel l-mdina wla les postes">📍 Beddel l-mdina / poste</button>
        <button type="button" class="chip" data-cat="Feedback Offres" data-txt="Had l-offres dyal l-youm ma mnasbinch">👎 Offres ma mnasbinch</button>
      </div>
      <form id="f">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <select id="cat">
            <option value="Question Générale">💬 Sou2al (Question)</option>
            <option value="Feedback Offres">⭐ Ra2yi f l-offres</option>
            <option value="Changement Critères">📍 Beddel mdina / poste</option>
            <option value="Question Entretien">🎤 Préparation entretien</option>
          </select>
          <span id="st" class="st">🔒 Prêt</span>
        </div>
        <div class="row">
          <textarea id="inp" rows="2" placeholder="Kteb hna b Darija wla b Français..." required></textarea>
          <button type="submit">Sift →</button>
        </div>
      </form>
    </div>
  </div>
  <script>
    const ENDPOINT = ${JSON.stringify(selfUrl)};
    const msgs = document.getElementById("msgs"), f = document.getElementById("f"), inp = document.getElementById("inp"), cat = document.getElementById("cat"), st = document.getElementById("st");
    function add(cls, txt){const d=document.createElement("div");d.className="msg "+cls;d.textContent=txt;msgs.appendChild(d);msgs.scrollTop=msgs.scrollHeight;}
    add("agent","Salam Houda! 👋 Ana l-Agent dyalek dyal l-khedma. Sewlini 3la ay entretien, charika, wla 3tini ra2yek f l-offres b Darija wla b Français!");
    function send(txt){
      const t=txt.trim(); if(!t) return;
      add("user",t); inp.value=""; st.textContent="⏳ Envoi...";
      const q=new URLSearchParams({action:"feedback",category:cat.value,message:t,context:"Email Digest Assistant"});
      fetch(ENDPOINT+"?"+q.toString(),{mode:"no-cors"}).then(()=>{st.textContent="✅ T-sajjel o wsel!";});
      setTimeout(()=>{
        const l=t.toLowerCase();
        if(l.includes("entretien")||l.includes("prepar")) add("agent","💡 Rakkzi 3la l-PFE dyalek f LEONI Berrechid (efficience ligne LAD MERGE P2JO PPL), SEWS Cabind o OCP + outils Lean (5S, SMED, VSM, AMDEC). Sjelna talabek!");
        else if(l.includes("mdina")||l.includes("beddel")||l.includes("casa")||l.includes("tanger")) add("agent","📍 Wakhha a Houda! Sjelna talabek bach n-beddlou l-mdoun/postes f l-prochaine veille!");
        else add("agent","✅ Chokran a Houda! L-message dyalek t-sajjel o wsel automatiquement.");
      },400);
    }
    f.addEventListener("submit",e=>{e.preventDefault();send(inp.value);});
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
      return ContentService.createTextOutput(JSON.stringify({ ok: true }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    handleTrackingPixel(params);
  } catch (err) {
    Logger.log(err);
  }

  return ContentService.createTextOutput("")
    .setMimeType(ContentService.MimeType.TEXT);
}
