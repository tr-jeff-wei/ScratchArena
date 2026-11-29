/* Google Apps Script JSONP reader for public game session records. */

function saGetGameSessions() {
  if (!saIsGoogleSheetsConfigured()) {
    return Promise.reject(new Error("Google Apps Script URL is not configured."));
  }

  const callbackName = `saSessionsCallback${Date.now()}${Math.random().toString(36).slice(2)}`;
  const script = document.createElement("script");
  const url = new URL(SA_GOOGLE_APPS_SCRIPT_URL);
  url.searchParams.set("callback", callbackName);
  url.searchParams.set("_", String(Date.now()));

  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error("Timed out while loading Google Sheets sessions."));
    }, 15000);

    function cleanup() {
      clearTimeout(timeout);
      delete window[callbackName];
      script.remove();
    }

    window[callbackName] = (result) => {
      cleanup();
      if (result && result.error) {
        reject(new Error(result.error));
        return;
      }
      if (!result || !Array.isArray(result.sessions)) {
        reject(new Error("Google Apps Script returned an invalid sessions response."));
        return;
      }

      resolve(result.sessions.map((session) => ({
        id: String(session.id || ""),
        player_id: String(session.user_id || ""),
        scratch_project_id: String(session.project_id || ""),
        score: Number(session.score),
        created_at: String(session.submitted_at || ""),
      })));
    };

    script.onerror = () => {
      cleanup();
      reject(new Error("Could not load sessions from Google Apps Script."));
    };
    script.src = url.toString();
    document.head.appendChild(script);
  });
}
