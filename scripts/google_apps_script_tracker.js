/**
 * Google Apps Script — Free Email Open-Tracking Pixel for Industrial Hunter
 *
 * Setup (takes ~1 minute):
 * 1. Create a new Google Sheet (e.g., "Email Open Tracker - Houda Tazi").
 * 2. Go to Extensions > Apps Script.
 * 3. Paste this entire script and save.
 * 4. (Optional) Fill in TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID or DISCORD_WEBHOOK_URL below
 *    to receive instant alerts when a recruiter opens your email.
 * 5. Click Deploy > New deployment > Select type: "Web app".
 *    - Execute as: "Me"
 *    - Who has access: "Anyone"
 * 6. Copy the Web App URL and add it as TRACKING_PIXEL_URL in your .env and GitHub Secrets.
 */

const TELEGRAM_BOT_TOKEN = "";
const TELEGRAM_CHAT_ID = "";
const DISCORD_WEBHOOK_URL = "";

// 1x1 transparent GIF (base64)
const PIXEL_GIF_BASE64 = "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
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

    const message = `👀 Email ouvert par un recruteur !\n🏢 Entreprise : ${company}\n💼 Poste : ${title}\n📧 Destinataire : ${to}`;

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
  } catch (err) {
    // Always return the tracking pixel even if logging fails
    Logger.log(err);
  }

  return ContentService.createTextOutput("")
    .setMimeType(ContentService.MimeType.TEXT);
}
