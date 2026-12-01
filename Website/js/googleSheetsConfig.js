/* Set this to the deployed Google Apps Script web app URL ending in /exec. */
const SA_GOOGLE_APPS_SCRIPT_URL = "https://example.invalid/REPLACE_WITH_YOUR_DEPLOYMENT_ID";

function saIsGoogleSheetsConfigured() {
  return /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(
    SA_GOOGLE_APPS_SCRIPT_URL
  );
}
