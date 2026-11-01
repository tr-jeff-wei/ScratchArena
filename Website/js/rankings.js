/* ScratchArena — rankings page logic */

(function () {
  SA.mountNavbar("rankings");
  SA.mountFooter();

  const tabsRoot = document.getElementById("rankings-tabs");
  const boardRoot = document.getElementById("rankings-board-root");

  let projects = [];
  let activeId = null;
  let loading = true;
  let loadError = "";

  function renderTabs() {
    tabsRoot.innerHTML = projects.map(
      (project) => {
        const info = project.info && typeof project.info === "object" ? project.info : {};
        const name = info.title || `Scratch project ${project.scratch_id}`;
        return `<button class="tab-btn clip-btn${String(project.scratch_id) === activeId ? " active" : ""}" data-project-id="${SA.escapeHTML(project.scratch_id)}">${SA.escapeHTML(name)}</button>`;
      }
    ).join("");

    tabsRoot.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeId = btn.dataset.projectId;
        renderTabs();
        renderBoard();
      });
    });
  }

  function renderBoard() {
    if (loading) {
      boardRoot.innerHTML = '<div class="session-empty">Loading Scratch projects...</div>';
      return;
    }
    if (loadError) {
      boardRoot.innerHTML = `<div class="warning-box clip-btn">Could not load Scratch projects: ${SA.escapeHTML(loadError)}</div>`;
      return;
    }
    if (!projects.length) {
      boardRoot.innerHTML = '<div class="session-empty">No Scratch projects are available.</div>';
      return;
    }

    const project = projects.find((item) => String(item.scratch_id) === activeId);
    if (!project) {
      boardRoot.innerHTML = "";
      return;
    }
    const info = project.info && typeof project.info === "object" ? project.info : {};
    const name = info.title || `Scratch project ${project.scratch_id}`;

    // fresh wrapper each render so the fade-swap entrance animation re-triggers
    const wrapper = document.createElement("div");
    wrapper.className = "rankings-board";
    wrapper.innerHTML = `
      <div class="rankings-board-title">
        <h2 class="section-title" style="font-size:1.25rem;">${SA.escapeHTML(name)}</h2>
      </div>
      <p class="section-desc">${SA.escapeHTML(project.author || "Unknown creator")} · Project ${SA.escapeHTML(project.scratch_id)}</p>
      <div class="leaderboard-mount"><div class="session-empty">Loading project scores...</div></div>
    `;

    boardRoot.innerHTML = "";
    boardRoot.appendChild(wrapper);

    loadProjectScores(project, wrapper.querySelector(".leaderboard-mount"));
  }

  async function loadProjectScores(project, container) {
    const supabase = saGetSupabaseClient();
    if (!supabase) {
      container.innerHTML = '<div class="warning-box clip-btn">Supabase is not configured for this page.</div>';
      return;
    }

    const { data: sessions, error } = await supabase
      .from("game_sessions")
      .select("*")
      .eq("scratch_project_id", String(project.scratch_id))
      .order("score", { ascending: false })
      .order("created_at", { ascending: true })
      .limit(50);

    if (!container.isConnected) return;
    if (error) {
      container.innerHTML = `<div class="warning-box clip-btn">Could not load project scores: ${SA.escapeHTML(error.message)}</div>`;
      return;
    }
    if (!sessions || !sessions.length) {
      container.innerHTML = '<div class="session-empty">No runs recorded for this project yet.</div>';
      return;
    }

    container.innerHTML = `
      <div class="leaderboard glow-border clip-panel">
        <div class="leaderboard-header">
          <div class="leaderboard-title">
            <span class="leaderboard-dot"></span>
            <h3 class="leaderboard-heading">Player Scores</h3>
          </div>
        </div>
        <div class="leaderboard-rows">
          ${sessions.map((session, index) => {
            const rank = index + 1;
            const rankClass = { 1: "rank-1", 2: "rank-2", 3: "rank-3" }[rank] || "";
            const score = Number(session.score) || 0;
            const seconds = Number(session.time_taken_seconds);
            const time = Number.isFinite(seconds) ? `${seconds.toFixed(1)}s` : "Time unavailable";
            return `
              <div class="leaderboard-row${rankClass ? " rank-glow" : ""}">
                <div class="rank-badge ${rankClass}">${rank}</div>
                <div class="leaderboard-player">
                  <div class="player-row"><span class="player-name">${SA.escapeHTML(session.player_id)}</span></div>
                  <span class="player-date">${SA.escapeHTML(time)} · ${SA.formatDate(session.created_at)}</span>
                </div>
                <div class="player-score">${score.toLocaleString()}</div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }

  async function loadProjects() {
    const supabase = saGetSupabaseClient();
    if (!supabase) {
      loading = false;
      loadError = "Supabase is not configured for this page.";
      renderBoard();
      return;
    }

    const { data, error } = await supabase
      .from("scratch_projects")
      .select("*")
      .order("create_time", { ascending: false });

    loading = false;
    if (error) {
      loadError = error.message;
    } else {
      projects = data || [];
      activeId = projects.length ? String(projects[0].scratch_id) : null;
    }

    renderTabs();
    renderBoard();
  }

  renderBoard();
  loadProjects();
})();
