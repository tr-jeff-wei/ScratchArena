/* ScratchArena — arena page logic */

(function () {
  SA.mountNavbar("arena");
  SA.mountFooter();

  const params = new URLSearchParams(window.location.search);
  const levelId = params.get("level");
  const level = levelId ? saGetLevel(levelId) : undefined;

  const headerRoot = document.getElementById("arena-header");
  const viewerRoot = document.getElementById("viewer-root");
  const instructionsRoot = document.getElementById("instructions-root");
  const leaderboardRoot = document.getElementById("leaderboard-root");

  async function loadScratchProject(projectId) {
    if (!/^\d+$/.test(projectId)) {
      renderProjectError("Invalid Scratch project ID.");
      return;
    }

    const supabase = saGetSupabaseClient();
    if (!supabase) {
      renderProjectError("Supabase is not configured for this page.");
      return;
    }

    const { data: project, error } = await supabase
      .from("scratch_projects")
      .select("*")
      .eq("scratch_id", projectId)
      .maybeSingle();

    if (error || !project) {
      renderProjectError(error ? error.message : "This project could not be found.");
      return;
    }

    const info = project.info && typeof project.info === "object" ? project.info : {};
    const name = info.title || `Scratch project ${project.scratch_id}`;
    const description = info.description || "No project description is available.";
    const author = project.author || "Unknown creator";
    const authorInitials = author.slice(0, 2).toUpperCase();
    const scratchURL = `https://scratch.mit.edu/projects/${encodeURIComponent(project.scratch_id)}/`;
    const thumbnailURL = `https://uploads.scratch.mit.edu/get_image/project/${encodeURIComponent(project.scratch_id)}_480x360.png`;

    headerRoot.classList.add("project-arena-header");
    viewerRoot.parentElement.classList.add("project-arena-layout");

    document.title = `${name} — ScratchArena`;
    headerRoot.innerHTML = `
      <div class="project-heading-copy">
        <div class="project-heading-kicker">
          <a class="crumb-link" href="index.html#levels">&lsaquo; Dashboard</a>
          <span class="crumb-sep">/</span>
          <span>PROJECT ${SA.escapeHTML(project.scratch_id)}</span>
        </div>
        <h1 class="project-arena-title font-display">${SA.escapeHTML(name)}</h1>
        <p class="project-header-description">${SA.escapeHTML(description)}</p>
      </div>
      <div class="project-arena-status"><span class="status-dot live"></span><span>SCRATCH PROJECT</span></div>
    `;

    viewerRoot.innerHTML = `
      <div class="viewer project-viewer glow-border clip-panel">
        <div class="viewer-topbar project-preview-topbar">
          <div class="viewer-dots">
            <span class="viewer-dot" style="background:rgba(255,59,59,0.8);"></span>
            <span class="viewer-dot" style="background:rgba(255,157,46,0.8);"></span>
            <span class="viewer-dot" style="background:rgba(126,168,216,0.8);"></span>
            <span class="viewer-url">SCRATCH / ${SA.escapeHTML(project.scratch_id)}</span>
          </div>
          <div class="viewer-status"><span class="status-dot live"></span><span>PREVIEW</span></div>
        </div>
        <div class="viewer-viewport project-view-viewport">
          <a class="project-preview-link" href="${scratchURL}" target="_blank" rel="noopener noreferrer" aria-label="Open ${SA.escapeHTML(name)} on Scratch">
            <img class="project-preview-image" src="${thumbnailURL}" alt="${SA.escapeHTML(name)} project thumbnail">
            <div class="project-preview-hud" aria-hidden="true">
              <div class="project-preview-hud-top">
                <span class="project-preview-chip"><span class="project-preview-live-dot"></span>PROJECT DISPLAY</span>
                <span class="project-preview-chip">4:3 / SCRATCH</span>
              </div>
              <div class="project-preview-hud-bottom">
                <div>
                  <span class="project-preview-eyebrow">NOW VIEWING</span>
                  <strong class="project-preview-title">${SA.escapeHTML(name)}</strong>
                </div>
                <span class="project-preview-byline">BY ${SA.escapeHTML(author)}</span>
              </div>
            </div>
            <span class="viewer-icon project-play-button clip-btn" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="var(--sa-orange-400)"><path d="M8 5v14l11-7z" /></svg>
            </span>
          </a>
        </div>
        <div class="project-statbar">
          <div class="project-stat">
            <span class="project-stat-label">Scratch ID</span>
            <strong>${SA.escapeHTML(project.scratch_id)}</strong>
          </div>
          <div class="project-stat">
            <span class="project-stat-label">Views</span>
            <strong>${Number(info.views || 0).toLocaleString()}</strong>
          </div>
          <div class="project-stat">
            <span class="project-stat-label">Loves</span>
            <strong>${Number(info.loves || 0).toLocaleString()}</strong>
          </div>
        </div>
      </div>
    `;

    const previewImage = viewerRoot.querySelector(".project-preview-image");
    previewImage.addEventListener("error", () => previewImage.remove(), { once: true });

    instructionsRoot.innerHTML = `
      <div class="hud-panel glow-border clip-panel">
        <div class="hud-header">
          <span class="hud-dot"></span>
          <h3 class="hud-title">Mission Briefing</h3>
        </div>
          <div class="hud-body project-briefing-body">
          <div>
              <p class="project-objective-kicker">01 / Objective</p>
              <p class="project-objective">${SA.escapeHTML(description)}</p>
          </div>
            <div class="project-owner-row">
              <div class="project-owner-mark" aria-hidden="true">${SA.escapeHTML(authorInitials)}</div>
              <div>
                <span class="project-owner-label">Created by</span>
                <strong class="project-owner-name">${SA.escapeHTML(author)}</strong>
            </div>
          </div>
            <div class="project-briefing-status"><span class="hud-dot"></span><span>READY TO PLAY</span></div>
        </div>
      </div>
    `;
  }

  function renderProjectError(message) {
    document.title = "Project not found — ScratchArena";
    headerRoot.innerHTML = `
      <div class="arena-crumbs">
        <a class="crumb-link" href="index.html">&lsaquo; Dashboard</a>
        <h1 class="arena-title">Project unavailable</h1>
      </div>
    `;
    viewerRoot.innerHTML = `<div class="warning-box clip-btn">${SA.escapeHTML(message)}</div>`;
    instructionsRoot.innerHTML = "";
    leaderboardRoot.innerHTML = "";
  }

  const projectId = params.get("project");
  if (projectId) {
    loadScratchProject(projectId);
    return;
  }

  if (!level) {
    const needsProjectSelection = !levelId;
    document.title = needsProjectSelection ? "Choose an arena — ScratchArena" : "Arena not found — ScratchArena";
    headerRoot.innerHTML = `
      <div class="arena-crumbs">
        <a class="crumb-link" href="index.html">&lsaquo; Dashboard</a>
        <span class="crumb-sep">/</span>
        <h1 class="arena-title">${needsProjectSelection ? "Choose an arena" : "Arena not found"}</h1>
      </div>
    `;
    viewerRoot.innerHTML = needsProjectSelection
      ? `
        <div class="hud-panel glow-border clip-panel">
          <div class="hud-header"><span class="hud-dot"></span><h3 class="hud-title">No project selected</h3></div>
          <div class="hud-body">
            <p class="project-description">Choose a Scratch project from the dashboard to enter its arena.</p>
            <a class="btn-accent clip-btn" href="index.html#levels">Browse projects</a>
          </div>
        </div>
      `
      : `<p style="color:var(--sa-mute);">No level matches id "${SA.escapeHTML(levelId)}". Head back to the dashboard and pick a live arena.</p>`;
    instructionsRoot.innerHTML = "";
    leaderboardRoot.innerHTML = "";
    return;
  }

  document.title = `${level.name} — ScratchArena`;

  headerRoot.innerHTML = `
    <div class="arena-crumbs">
      <a class="crumb-link" href="index.html">&lsaquo; Dashboard</a>
      <span class="crumb-sep">/</span>
      <h1 class="arena-title font-display">${SA.escapeHTML(level.name)}</h1>
      ${SA.difficultyBadgeHTML(level.difficulty)}
    </div>
    <div class="arena-meta"><strong>${level.playerCount.toLocaleString()}</strong> competitors have entered this arena</div>
  `;

  // ---- viewer (Scratch project placeholder monitor) ----
  const slug = level.name.toLowerCase().replace(/\s+/g, "-");
  viewerRoot.innerHTML = `
    <div class="viewer glow-border clip-panel">
      <div class="viewer-topbar">
        <div class="viewer-dots" style="display:flex; align-items:center;">
          <span class="viewer-dot" style="background:rgba(255,59,59,0.8);"></span>
          <span class="viewer-dot" style="background:rgba(255,157,46,0.8); margin-left:8px;"></span>
          <span class="viewer-dot" style="background:rgba(126,168,216,0.8); margin-left:8px;"></span>
          <span class="viewer-url">scratcharena.io/embed/${slug}</span>
        </div>
        <div class="viewer-status">
          <span class="status-dot" id="status-dot"></span>
          <span id="status-label">Standby</span>
        </div>
      </div>

      <div class="viewer-viewport sa-scanlines">
        <!--
          REAL INTEGRATION HOOK:
          Replace this placeholder with the actual embedded Scratch project,
          e.g. <iframe src="https://scratch.mit.edu/projects/PROJECT_ID/embed">
          The browser extension will attach to this iframe (or a sibling
          content-script context) to read block state and report scores via
          the mock flow simulated in js/extensionApi.js.
        -->
        <div class="viewer-content">
          <div class="viewer-icon clip-btn">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="var(--sa-orange-400)"><path d="M8 5v14l11-7z" /></svg>
          </div>
          <div>
            <p class="viewer-heading">Scratch Project Viewport</p>
            <p class="viewer-copy">The embedded Scratch editor will render here once project integration is wired up.</p>
          </div>
          <button class="btn-accent clip-btn" id="simulate-load-btn">Simulate Load</button>
        </div>
      </div>

      <div class="viewer-footer">
        <span id="stat-fps">FPS: --</span>
        <span id="stat-blocks">BLOCKS: --</span>
        <span id="stat-latency">LATENCY: --</span>
      </div>
    </div>
  `;

  let isRunning = false;
  const statusDot = document.getElementById("status-dot");
  const statusLabel = document.getElementById("status-label");
  const loadBtn = document.getElementById("simulate-load-btn");
  loadBtn.addEventListener("click", () => {
    isRunning = !isRunning;
    statusDot.classList.toggle("live", isRunning);
    statusLabel.textContent = isRunning ? "Live" : "Standby";
    loadBtn.textContent = isRunning ? "Stop Preview" : "Simulate Load";
    document.getElementById("stat-fps").textContent = "FPS: " + (isRunning ? "30" : "--");
    document.getElementById("stat-blocks").textContent = "BLOCKS: " + (isRunning ? "42" : "--");
    document.getElementById("stat-latency").textContent = "LATENCY: " + (isRunning ? "18ms" : "--");
  });

  // ---- HUD instructions panel ----
  instructionsRoot.innerHTML = `
    <div class="hud-panel glow-border clip-panel">
      <div class="hud-header">
        <span class="hud-dot"></span>
        <h3 class="hud-title">Mission Briefing</h3>
      </div>
      <div class="hud-body">
        <div>
          <p class="hud-label">Objective</p>
          <ul class="hud-list">
            ${level.instructions
              .map(
                (line, i) => `<li><span class="num">${String(i + 1).padStart(2, "0")}</span><span>${SA.escapeHTML(line)}</span></li>`
              )
              .join("")}
          </ul>
        </div>
        <div>
          <p class="hud-label">Editable Blocks</p>
          <div class="block-chips">
            ${level.allowedBlocks.map((b) => `<span class="block-chip">${SA.escapeHTML(b)}</span>`).join("")}
          </div>
        </div>
        <div class="warning-box clip-btn">
          <span style="font-weight:900;">!</span>
          <span>Changing anything outside the editable zone will result in an automatic fail.</span>
        </div>
      </div>
    </div>
  `;

  // ---- leaderboard ----
  SA.mountLeaderboard(leaderboardRoot, level.id, SA_LEADERBOARDS[level.id] || []);
})();
