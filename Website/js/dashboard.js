/* ScratchArena — dashboard page logic */

(function () {
  SA.mountNavbar("dashboard");
  SA.mountFooter();

  const heroLogo = document.getElementById("hero-logo");
  if (heroLogo) heroLogo.innerHTML = SA.logoSVG(88);

  const statsGrid = document.getElementById("stats-grid");
  const stats = [
    { id: "active-arenas", label: "Active Arenas", value: "—" },
    { id: "competitors", label: "Competitors", value: "—" },
    { id: "runs-today", label: "Runs Graded Today", value: "—" },
    { id: "player-rank", label: "Your Rank", value: "—", accent: true },
  ];
  statsGrid.innerHTML = stats
    .map(
      (s) => `
        <div>
          <div class="stat-value font-display${s.accent ? " accent" : ""}" data-stat-value="${s.id}">${s.value}</div>
          <div class="stat-label">${s.label}</div>
        </div>
      `
    )
    .join("");

  const grid = document.getElementById("level-grid");
  const gradients = [
    ["#3d5a80", "#182741"],
    ["#ff8c1a", "#b34d00"],
    ["#7ea8d8", "#24344a"],
    ["#ff9d2e", "#7ea8d8"],
  ];

  function setStat(id, value) {
    const element = statsGrid.querySelector(`[data-stat-value="${id}"]`);
    if (element) element.textContent = String(value);
  }

  async function loadDashboardStats() {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    try {
      const sessions = await saGetGameSessions();
      const competitors = new Set(sessions.map((session) => session.player_id).filter(Boolean));
      const runsToday = sessions.filter((session) => {
        const submittedAt = Date.parse(session.created_at);
        return Number.isFinite(submittedAt) && submittedAt >= startOfDay.getTime();
      });

      setStat("competitors", competitors.size.toLocaleString());
      setStat("runs-today", runsToday.length.toLocaleString());
    } catch (error) {
      console.error("Could not load Google Sheets dashboard stats:", error);
      setStat("competitors", "!");
      setStat("runs-today", "!");
      ["competitors", "runs-today"].forEach((id) => {
        const element = statsGrid.querySelector(`[data-stat-value="${id}"]`);
        if (element) element.title = error.message;
      });
    }
  }

  function projectName(project, id) {
    const info = project.info && typeof project.info === "object" ? project.info : {};
    return info.title || project.name || project.title || project.project_name || project.project_title || `Scratch project ${id || ""}`.trim();
  }

  function projectDescription(project) {
    const info = project.info && typeof project.info === "object" ? project.info : {};
    const description = info.description || project.description || project.project_description || project.tagline;
    return typeof description === "string" && description.trim()
      ? description
      : "Open this Scratch project in a new tab.";
  }

  function renderProjects(projects) {
    setStat("active-arenas", projects.length.toLocaleString());

    if (!projects.length) {
      grid.innerHTML = '<p class="section-desc">No projects are visible. Check that public.scratch_projects has rows and allows SELECT access for the anon role.</p>';
      return;
    }

    grid.innerHTML = projects.map((project, index) => {
      const id = project.scratch_id || project.scratch_project_id || project.project_id || project.id;
      const name = projectName(project, id);
      const href = id ? `arena.html?project=${encodeURIComponent(id)}` : null;
      const [colorStart, colorEnd] = gradients[index % gradients.length];
      const thumbnailURL = /^\d+$/.test(String(id || ""))
        ? `https://uploads.scratch.mit.edu/get_image/project/${encodeURIComponent(id)}_480x360.png`
        : "";
      const card = `
        <div class="level-thumb sa-scanlines" style="background:linear-gradient(135deg, ${colorStart}, ${colorEnd});">
          ${thumbnailURL ? `<img class="project-thumbnail" src="${thumbnailURL}" alt="" loading="lazy">` : ""}
          <span class="level-tag">Scratch project</span>
          ${id ? `<span class="level-tag">ID ${SA.escapeHTML(id)}</span>` : ""}
          ${project.author ? `<span class="level-tag">By ${SA.escapeHTML(project.author)}</span>` : ""}
        </div>
        <div class="level-body">
          <div>
            <h3 class="level-name font-display">${SA.escapeHTML(name)}</h3>
            <p class="level-tagline">${SA.escapeHTML(projectDescription(project))}</p>
          </div>
          <div class="level-footer">
            <span class="level-footer-hint">Open Scratch project</span>
            <span class="level-footer-arrow">&rsaquo;&rsaquo;</span>
          </div>
        </div>
      `;
      return href
        ? `<a href="${SA.escapeHTML(href)}" class="level-card clip-card" style="animation-delay:${index * 0.07}s;">${card}</a>`
        : `<article class="level-card clip-card" style="animation-delay:${index * 0.07}s;">${card}</article>`;
    }).join("");

    grid.querySelectorAll(".project-thumbnail").forEach((image) => {
      image.addEventListener("error", () => image.remove(), { once: true });
    });
  }

  async function loadProjects() {
    grid.innerHTML = '<p class="section-desc">Loading Scratch projects...</p>';
    const supabase = saGetSupabaseClient();
    if (!supabase) {
      grid.innerHTML = '<div class="warning-box clip-btn">Supabase is not configured for this page.</div>';
      return;
    }
    const { data, error } = await supabase.from("scratch_projects").select("*");
    if (error) {
      grid.innerHTML = `<div class="warning-box clip-btn">Could not load Scratch projects: ${SA.escapeHTML(error.message)}</div>`;
      return;
    }

    renderProjects(data || []);
  }

  loadDashboardStats();
  loadProjects();
})();
