# ScratchArena Website

A static HTML/CSS/JavaScript prototype. Serve the `Website` folder with any static file host or local server; no build step is required.

## Website data: Google Sheets + Apps Script

The Scratch extension submits successful challenge results to Google Apps Script. The script appends these four fields to a `game_sessions` tab. The dashboard stats, project rankings, and Live Sessions page read these results:

| Column | Value |
| --- | --- |
| `user_id` | Numeric Scratch account ID |
| `project_id` | Scratch project ID |
| `score` | The project's `score` variable |
| `submitted_at` | Submission time in ISO 8601 format |

The dashboard, project leaderboards, Arena project details, and Live Sessions project names also read the `scratch_projects` tab:

| Column | Value |
| --- | --- |
| `scratch_id` | Scratch project ID |
| `title` | Project title |
| `description` | Project description |
| `author` | Creator name |
| `create_time` | Creation time (date or ISO 8601 format) |
| `views` | Scratch project view count |
| `loves` | Scratch project love count |

### Setup

1. Create a Google spreadsheet. Copy its ID from the URL between `/d/` and `/edit`.
2. In **Extensions → Apps Script**, copy `google-apps-script/Code.gs` into the script editor. The script creates both tabs and their header rows on first use.
3. Deploy the Apps Script as a **Web app**, execute as yourself, and allow access to anyone. Copy the deployed URL ending in `/exec`.
4. Add project records to the `scratch_projects` tab using the columns above. Keep the header row in the listed order.
5. From the repository root, run `set_deploy_conf.bat` and enter the spreadsheet ID and deployed URL. It updates `SPREADSHEET_ID` in `Website/google-apps-script/Code.gs` and the URL in both the website and extension configuration.
6. To test, leave those settings in the working tree and use the website/extension normally. Before committing or publishing the public repository, run `erase_conf.bat`; it replaces all three values with non-production placeholders. Run `set_deploy_conf.bat` again when you need to test.
7. Reload the unpacked browser extension after changing its URL.
8. Publish a new Apps Script deployment version after changing `Code.gs`. Open `sessions.html` to verify the API returns data, and check the dashboard for the project catalogue.

The extension only marks step **3.2 上傳伺服器** complete after Apps Script confirms the append. If the user is not signed into Scratch, the score is missing, or the endpoint is not configured, the extension shows an upload failure instead.

The Apps Script web app is publicly accessible so the extension can submit results and the static website can read them. Its input checks do not prove that a score was earned legitimately; do not use this prototype as a tamper-proof competition or for sensitive data.
The deployment URL and spreadsheet ID are present in client-side source and are not secrets. These scripts help avoid publishing environment-specific values; they do not provide access control.

## Pages

- `index.html` — dashboard and project catalogue
- `arena.html?project=<Scratch project ID>` — project details
- `rankings.html` — scores filtered by project
- `sessions.html` — latest submitted results (refreshes every 30 seconds)
- `js/googleSheetsConfig.js` and `js/sessionsApi.js` — Apps Script connection and website data readers
- `google-apps-script/Code.gs` — Apps Script web app for appending results and reading sessions/projects
