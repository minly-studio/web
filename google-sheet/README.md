# Contact form to Google Sheet

The contact form on `contact.html` posts each submission to a Google Apps
Script web app, which appends a row to a Google Sheet. No server of our own,
no third-party form service, works on GitHub Pages.

## One-time setup (about 5 minutes)

1. **Create the sheet.** Go to sheets.new. Put these headers in row 1:

   | Timestamp | Name | Email | Organisation | Message | Page |
   | --- | --- | --- | --- | --- | --- |

2. **Open the script editor.** In the sheet: Extensions > Apps Script. Delete
   anything in `Code.gs`, paste the contents of `Code.gs` from this folder,
   and save.

3. **Deploy it.** Click **Deploy > New deployment**, choose type **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Click **Deploy**, approve the permissions (Google shows a warning that
     the app is not verified because it is your own script; click
     Advanced > Go to project > Allow).
   - Copy the **Web app URL**. It ends in `/exec`.

   If you ever change `Code.gs`, use **Deploy > Manage deployments > Edit
   (pencil) > Version: New version > Deploy** so the same URL picks it up.

4. **Point the site at it.** In `contact.html`, add the URL to the form:

   ```html
   <form class="form" data-contact-form data-endpoint="https://script.google.com/macros/s/XXXX/exec" novalidate>
   ```

5. **Test.** Open the contact page, send a note, and check that a row shows up
   in the sheet within a few seconds. Then send one more and confirm the
   status line says who we will reply to.

## What the form sends

`POST` as form-encoded fields: `name`, `email`, `organisation`, `message`,
`page` (the path of the page the form was sent from). A hidden `website`
field is a spam trap: if a bot fills it, the script replies OK and stores
nothing.

The script returns JSON `{ "ok": true }`. Any non-OK reply or network error
shows a message asking the visitor to write to `contact@minly.ai` instead.

## Until the URL is set

With `data-endpoint=""` the form keeps the old behaviour: it opens the
visitor's mail app with the message pre-filled and addressed to
`contact@minly.ai`. The status line says so.

## Limits and notes

- Apps Script quotas are far above what a studio contact form needs (20,000
  URL fetches a day on consumer accounts).
- Rows appear in arrival order. The timestamp is the Google account's timezone.
- To get a notification as well as the row: in Apps Script, set a trigger
  on a function that mails you when a row is added, or just watch the sheet.
- Anyone who has the `/exec` URL can append rows, which is the same as anyone
  being able to send the form. The honeypot stops naive bots; if spam ever
  arrives, add a simple Cloudflare Turnstile check in the script.
