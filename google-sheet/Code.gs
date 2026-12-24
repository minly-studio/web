/**
 * Minly contact form -> Google Sheet.
 *
 * Setup (see README.md in this folder for the click-by-click version):
 *   1. Create a Google Sheet with these headers in row 1:
 *        Timestamp | Name | Email | Organisation | Message | Page
 *   2. Extensions > Apps Script, paste this file, save.
 *   3. Deploy > New deployment > Web app
 *        Execute as: Me
 *        Who has access: Anyone
 *   4. Copy the web app URL (it ends in /exec) into the contact form:
 *        <form class="form" data-contact-form data-endpoint="https://script.google.com/.../exec">
 *   5. Send one test message from the site and check that a row appears.
 *
 * Every POST appends one row. The site's form sends form-encoded fields:
 * name, email, organisation, message, page.
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    var p = (e && e.parameter) || {};

    // Trim and cap what we store, and require the two fields the form requires.
    var name = String(p.name || '').trim().slice(0, 200);
    var email = String(p.email || '').trim().slice(0, 200);
    var org = String(p.organisation || '').trim().slice(0, 200);
    var message = String(p.message || '').trim().slice(0, 5000);
    var page = String(p.page || '').trim().slice(0, 200);

    if (!name || !email || message.length < 10 || email.indexOf('@') === -1) {
      return json({ ok: false, error: 'missing fields' });
    }

    // Honeypot filled by a bot: answer success, store nothing.
    if (p.website) {
      return json({ ok: true });
    }

    sheet.appendRow([new Date(), name, email, org, message, page]);
    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return json({ ok: true, service: 'minly contact form' });
}

function json(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
