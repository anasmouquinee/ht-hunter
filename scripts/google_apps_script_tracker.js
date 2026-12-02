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
    :root{--bg:#f8f7f4;--card:#ffffff;--subtle:#f1efe9;--line:#e5e2dc;--ink:#18181b;--muted:#52525b;--accent:#0d6e66;--accent-h:#0a5750;--soft:#eef7f6}
    *{box-sizing:border-box}
    body{font-family:system-ui,-apple-system,'Segoe UI',sans-serif;background:var(--bg);color:var(--ink);margin:0;padding:24px 16px;line-height:1.55}
    .grid{max-width:1040px;margin:0 auto;display:grid;grid-template-columns:310px 1fr;gap:20px;align-items:start}
    .side{display:flex;flex-direction:column;gap:14px}
    .box{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:18px;box-shadow:0 1px 2px rgba(24,24,27,.05)}
    .ptop{display:flex;align-items:center;gap:12px;margin-bottom:12px}
    .av{width:42px;height:42px;border-radius:50%;background:var(--accent);color:#fff;display:grid;place-items:center;font-weight:700;font-size:14px;flex-shrink:0}
    .pname{margin:0;font-size:15.5px;font-weight:700}
    .prole{margin:2px 0 0;font-size:12.5px;color:var(--muted)}
    .tags{display:flex;flex-wrap:wrap;gap:6px}
    .tag{font-size:12px;background:var(--bg);border:1px solid var(--line);padding:4px 8px;border-radius:6px}
    .box h1{margin:0 0 8px;font-size:17px;font-weight:700}
    .box p{margin:0 0 12px;font-size:13.5px;line-height:1.6;color:var(--muted)}
    .steps{display:flex;flex-direction:column;gap:8px}
    .step{display:flex;gap:10px;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:9px 11px;font-size:12.5px;color:var(--muted)}
    .num{width:22px;height:22px;border-radius:6px;background:var(--soft);color:var(--accent);font-weight:700;display:grid;place-items:center;flex-shrink:0}
    .step strong{display:block;color:var(--ink);font-size:13px}
    .card{background:var(--card);border:1px solid var(--line);border-radius:16px;box-shadow:0 8px 24px -6px rgba(24,24,27,.08);display:flex;flex-direction:column;height:600px;overflow:hidden}
    .top{padding:14px 18px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center}
    .top h2{margin:0;font-size:15px;font-weight:700}
    .pill{font-size:12px;font-weight:600;color:var(--accent);background:var(--soft);border:1px solid #cce7e4;padding:4px 10px;border-radius:999px}
    .msgs{flex:1;padding:18px;display:flex;flex-direction:column;gap:12px;overflow-y:auto;background:#fcfcfa}
    .msg{padding:11px 15px;border-radius:14px;font-size:14px;line-height:1.6;max-width:82%;white-space:pre-line}
    .agent{background:var(--card);border:1px solid var(--line);color:var(--ink);align-self:flex-start;border-bottom-left-radius:4px}
    .user{background:var(--accent);color:#fff;align-self:flex-end;border-bottom-right-radius:4px}
    .chips{padding:10px 16px;border-top:1px solid var(--line);background:var(--bg);display:flex;flex-wrap:wrap;gap:8px}
    .chip{background:var(--card);border:1px solid var(--line);color:var(--ink);border-radius:8px;min-height:36px;padding:6px 12px;font-size:12.5px;font-weight:500;cursor:pointer}
    .chip:hover{border-color:var(--accent);background:var(--soft)}
    form{padding:14px 16px;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:10px;background:var(--card)}
    .row{display:flex;gap:10px;align-items:flex-end}
    textarea{flex:1;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:10px 12px;font-family:inherit;font-size:14px;resize:none;min-height:44px}
    textarea:focus{outline:2px solid var(--accent);outline-offset:1px;border-color:transparent}
    select{background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:8px;min-height:36px;padding:6px 10px;font-size:13px}
    button[type=submit]{background:var(--accent);color:#fff;border:none;border-radius:10px;min-height:44px;padding:0 20px;font-weight:600;font-size:14px;cursor:pointer}
    button[type=submit]:hover{background:var(--accent-h)}
    .st{font-size:12.5px;color:var(--muted)}
    @media(max-width:820px){.grid{grid-template-columns:1fr}.card{height:540px}}
  </style>
</head>
<body>
  <div class="grid">
    <aside class="side">
      <div class="box">
        <div class="ptop">
          <div class="av">HT</div>
          <div><p class="pname">Houda Tazi</p><p class="prole">Ingénieure d'État · Génie Industriel</p></div>
        </div>
        <div class="tags">
          <span class="tag">LEONI Berrechid</span>
          <span class="tag">SEWS Cabind</span>
          <span class="tag">OCP El Jadida</span>
        </div>
      </div>
      <div class="box">
        <h1>Chno hiya had l-blassa?</h1>
        <p>Merhba bik a Houda. Hna tqedri tehder m3a l-Agent li kayqelleb lik 3la l-khedma kolla nhar f Génie Industriel.</p>
        <div class="steps">
          <div class="step"><span class="num">1</span><div><strong>Sewli 3la ay haja</strong>Préparation entretien, charikat, wla CV.</div></div>
          <div class="step"><span class="num">2</span><div><strong>3ti Ra2yek</strong>Gouli lina wach l-offres f l-email mnasbin.</div></div>
          <div class="step"><span class="num">3</span><div><strong>Beddel l-critères</strong>Zid chi mdina wla postes jdad.</div></div>
        </div>
      </div>
    </aside>
    <section class="card">
      <div class="top"><h2>Agent Carrière IA</h2><span class="pill">Darija &amp; Français</span></div>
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
    </section>
  </div>
  <script>
    const SELF_URL = ${JSON.stringify(selfUrl)};
    const msgs = document.getElementById("msgs"), f = document.getElementById("f"), inp = document.getElementById("inp"), cat = document.getElementById("cat"), st = document.getElementById("st");
    function add(cls, txt){const d=document.createElement("div");d.className="msg "+cls;d.textContent=txt;msgs.appendChild(d);msgs.scrollTop=msgs.scrollHeight;return d;}
    add("agent","Salam Houda! Ana l-Agent dyalek dyal l-khedma. Sewlini 3la ay entretien, charika, wla 3tini ra2yek f l-offres b Darija wla b Français.");
    function jsonp(url, ok, err){
      const cb="__htCb_"+Date.now()+"_"+Math.floor(Math.random()*9999), s=document.createElement("script");
      let done=false;
      const t=setTimeout(()=>{if(done)return;done=true;clean();err();},15000);
      function clean(){clearTimeout(t);try{delete window[cb];}catch(_){window[cb]=undefined;}if(s.parentNode)s.parentNode.removeChild(s);}
      window[cb]=function(d){if(done)return;done=true;clean();ok(d);};
      s.onerror=function(){if(done)return;done=true;clean();err();};
      s.src=url+(url.indexOf("?")>=0?"&":"?")+"callback="+encodeURIComponent(cb);
      document.head.appendChild(s);
    }
    function send(txt){
      const t=txt.trim(); if(!t) return;
      add("user",t); inp.value=""; st.textContent="Envoi en cours...";
      const typing=add("agent","Kaykteb l-jawab...");
      const q=new URLSearchParams({action:"feedback",category:cat.value,message:t,context:"Email Digest Assistant"});
      jsonp(SELF_URL+"?"+q.toString(),
        res=>{typing.textContent=(res&&res.reply)?res.reply:"Chokran a Houda! L-message dyalek t-sajjel.";st.textContent="T-sajjel o wsel";},
        ()=>{typing.textContent="Chokran a Houda! L-message dyalek t-sajjel.";st.textContent="T-sajjel";}
      );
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
        .setTitle("Espace Houda · Agent Carrière")
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
    }
    if (params.action === "feedback") {
      handleFeedback(params);
      const reply = askGemini(params.message || "", params.category || "");
      const jsonPayload = JSON.stringify({ ok: true, reply: reply });
      const cb = (params.callback || "").replace(/[^a-zA-Z0-9_.$]/g, "");
      if (cb) {
        return ContentService.createTextOutput(`${cb}(${jsonPayload})`)
          .setMimeType(ContentService.MimeType.JAVASCRIPT);
      }
      return ContentService.createTextOutput(jsonPayload)
        .setMimeType(ContentService.MimeType.JSON);
    }
    handleTrackingPixel(params);
  } catch (err) {
    Logger.log(err);
  }

  return ContentService.createTextOutput("")
    .setMimeType(ContentService.MimeType.TEXT);
}
