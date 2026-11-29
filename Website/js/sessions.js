/* ScratchArena — Google Sheets-backed session feed. */

(function () {
  SA.mountNavbar("sessions");
  SA.mountFooter();

  const PAGE_SIZE = 50;
  const feedRoot = document.getElementById("sessions-feed-root");
  let projectNames = new Map();

  function formatTimestamp(iso) {
    const date = new Date(iso);
    if (!Number.isFinite(date.getTime())) return "Date unavailable";
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  function sessionRowHTML(row, isNew) {
    const score = Number(row.score) || 0;
    const projectName = projectNames.get(String(row.scratch_project_id)) || row.scratch_project_id;
    return `
      <div class="session-row${isNew ? " just-updated" : ""}" data-session-id="${SA.escapeHTML(row.id)}">
        <div class="session-player">
          <span class="player-name">${SA.escapeHTML(row.player_id)}</span>
          <span class="player-date">${formatTimestamp(row.created_at)}</span>
        </div>
        <span class="block-chip session-project-chip">${SA.escapeHTML(projectName)}</span>
        <span class="session-time">Project ${SA.escapeHTML(row.scratch_project_id)}</span>
        <div class="player-score">${score.toLocaleString()}</div>
      </div>
    `;
  }

  function shellHTML(bodyHTML) {
    return `
      <div class="leaderboard glow-border clip-panel">
        <div class="leaderboard-header">
          <div class="leaderboard-title">
            <span class="leaderboard-dot" id="sessions-status-dot"></span>
            <h3 class="leaderboard-heading">Live Sessions</h3>
          </div>
          <button class="btn-accent clip-btn" id="sessions-refresh-btn">Refresh</button>
        </div>
        <div class="session-rows" id="sessions-list">${bodyHTML}</div>
      </div>
    `;
  }

  function renderShell(bodyHTML) {
    feedRoot.innerHTML = shellHTML(bodyHTML);
    const btn = document.getElementById("sessions-refresh-btn");
    if (btn) btn.addEventListener("click", loadSessions);
  }

  function renderSkeleton() {
    const skeletonRow = `
      <div class="session-row session-row-skeleton">
        <div class="session-player">
          <span class="skeleton-bar" style="width:110px;"></span>
          <span class="skeleton-bar" style="width:70px; height:10px;"></span>
        </div>
        <span class="skeleton-bar" style="width:90px;"></span>
        <span class="skeleton-bar" style="width:40px;"></span>
        <span class="skeleton-bar" style="width:50px;"></span>
      </div>
    `;
    renderShell(skeletonRow.repeat(6));
  }

  function renderError(message) {
    feedRoot.innerHTML = `
      <div class="warning-box clip-btn" style="align-items:flex-start;">
        <span style="font-weight:900;">!</span>
        <span>Couldn't load game sessions: ${SA.escapeHTML(message)}</span>
      </div>
    `;
  }

  function renderRows(rows) {
    if (!rows.length) {
      renderShell(`<div class="session-empty">No game sessions yet. They'll appear here the moment a player submits a run.</div>`);
      return;
    }
    renderShell(rows.map((r) => sessionRowHTML(r, false)).join(""));
  }

  async function loadSessions() {
    renderSkeleton();
    try {
      const sessions = await saGetGameSessions();
      try {
        const projectsResult = await fetchProjectNames();
        if (projectsResult) projectNames = projectsResult;
      } catch (error) {
        console.error("Could not load Scratch project names:", error);
      }
      renderRows(sessions.slice(0, PAGE_SIZE));
    } catch (error) {
      renderError(error.message);
      return;
    }
  }

  async function fetchProjectNames() {
    const supabase = saGetSupabaseClient();
    if (!supabase) return null;
    const { data, error } = await supabase.from("scratch_projects").select("scratch_id, info");
    if (error) throw new Error(error.message);
    return new Map((data || []).map((project) => {
      const info = project.info && typeof project.info === "object" ? project.info : {};
      return [String(project.scratch_id), info.title || `Scratch project ${project.scratch_id}`];
    }));
  }

  loadSessions();
  setInterval(loadSessions, 30000);
})();
