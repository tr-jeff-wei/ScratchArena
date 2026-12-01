/* Google Apps Script JSONP readers for the public website data. */

function saGetGoogleSheetsData(action, collection) {
  if (!saIsGoogleSheetsConfigured()) {
    return Promise.reject(new Error("Google Apps Script URL is not configured."));
  }

  const callbackName = `saSheetsCallback${Date.now()}${Math.random().toString(36).slice(2)}`;
  const script = document.createElement("script");
  const url = new URL(SA_GOOGLE_APPS_SCRIPT_URL);
  url.searchParams.set("callback", callbackName);
  url.searchParams.set("action", action);
  url.searchParams.set("_", String(Date.now()));

  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error(`Timed out while loading Google Sheets ${collection}.`));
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
      if (!result || !Array.isArray(result[collection])) {
        reject(new Error(`Google Apps Script returned an invalid ${collection} response.`));
        return;
      }

      resolve(result[collection]);
    };

    script.onerror = () => {
      cleanup();
      reject(new Error(`Could not load ${collection} from Google Apps Script.`));
    };
    script.src = url.toString();
    document.head.appendChild(script);
  });
}

function saGetGameSessions() {
  return saGetGoogleSheetsData("sessions", "sessions").then((sessions) =>
    sessions.map((session) => ({
      id: String(session.id || ""),
      player_id: String(session.user_id || ""),
      scratch_project_id: String(session.project_id || ""),
      score: Number(session.score),
      created_at: String(session.submitted_at || ""),
    }))
  );
}

function saGetScratchProjects() {
  return saGetGoogleSheetsData("projects", "projects");
}
