# ScratchArena Website

A static HTML/CSS/JavaScript prototype. Serve the `Website` folder with any static file host or local server; no build step is required.

## Result data: Google Sheets + Apps Script

The Scratch extension submits successful challenge results to Google Apps Script. The script appends these four fields to a `game_sessions` tab, and the dashboard stats, project rankings, and Live Sessions page read the same sheet:

| Column | Value |
| --- | --- |
| `user_id` | Numeric Scratch account ID |
| `project_id` | Scratch project ID |
| `score` | The project's `score` variable |
| `submitted_at` | Submission time in ISO 8601 format |

### Setup

1. Create a Google spreadsheet. Copy its ID from the URL between `/d/` and `/edit`.
2. In **Extensions → Apps Script**, copy `google-apps-script/Code.gs` into the script editor and replace `REPLACE_WITH_YOUR_GOOGLE_SHEET_ID` with that spreadsheet ID. The script creates the `game_sessions` tab and its header row on first use.
3. Deploy the Apps Script as a **Web app**, execute as yourself, and allow access to anyone. Copy the deployed URL ending in `/exec`.
4. Set that URL in `js/googleSheetsConfig.js` as `SA_GOOGLE_APPS_SCRIPT_URL`.
5. Set the same URL in `../extensions/scratch-arena/inject.js` as `GOOGLE_APPS_SCRIPT_URL`, then reload the unpacked browser extension.
6. Publish a new Apps Script deployment version after changing `Code.gs`. Open `sessions.html` to verify the API returns an empty list before submitting a challenge.

The extension only marks step **3.2 上傳伺服器** complete after Apps Script confirms the append. If the user is not signed into Scratch, the score is missing, or the endpoint is not configured, the extension shows an upload failure instead.

The Apps Script web app is publicly accessible so the extension can submit results and the static website can read them. Its input checks do not prove that a score was earned legitimately; do not use this prototype as a tamper-proof competition or for sensitive data.

## Scratch project catalogue

The website continues to use Supabase for the Scratch project catalogue (`scratch_projects`). Configure the project URL and public anon key in `js/supabaseConfig.js` if those pages need to load project names and metadata. Game session results no longer use Supabase.

## Pages

- `index.html` — dashboard and project catalogue
- `arena.html?project=<Scratch project ID>` — project details
- `rankings.html` — scores filtered by project
- `sessions.html` — latest submitted results (refreshes every 30 seconds)
- `js/googleSheetsConfig.js` and `js/sessionsApi.js` — Apps Script connection and result reader
- `google-apps-script/Code.gs` — Apps Script web app for appending and reading results
