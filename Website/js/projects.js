/* ScratchArena — project (arena) leaderboard page logic.
 * Unlike rankings.js (which ranks players within one arena), this ranks the
 * arenas themselves against each other, one leaderboard per category. */

(function () {
  SA.mountNavbar("projects");
  SA.mountFooter();

  const tabsRoot = document.getElementById("projects-tabs");
  const boardRoot = document.getElementById("projects-board-root");

  let activeId = SA_PROJECT_CATEGORIES[0].id;
  let projects = [];
  let loading = true;
  let loadError = "";

  function renderTabs() {
    tabsRoot.innerHTML = SA_PROJECT_CATEGORIES.map(
      (cat) =>
        `<button class="tab-btn clip-btn${cat.id === activeId ? " active" : ""}" data-category-id="${cat.id}">${SA.escapeHTML(cat.label)}</button>`
    ).join("");

    tabsRoot.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeId = btn.dataset.categoryId;
        renderTabs();
        renderBoard();
      });
    });
  }

  function renderBoard() {
    const category = SA_PROJECT_CATEGORIES.find((c) => c.id === activeId);
    if (!category) {
      boardRoot.innerHTML = "";
      return;
    }

    // fresh wrapper each render so the fade-swap entrance animation re-triggers
    const wrapper = document.createElement("div");
    wrapper.className = "rankings-board";
    wrapper.innerHTML = `
      <div class="rankings-board-title">
        <h2 class="section-title" style="font-size:1.25rem;">${SA.escapeHTML(category.label)}</h2>
      </div>
      <p class="section-desc">${SA.escapeHTML(category.description)}</p>
      <div class="leaderboard-mount"></div>
    `;

    boardRoot.innerHTML = "";
    boardRoot.appendChild(wrapper);

    if (loading) {
      wrapper.querySelector(".leaderboard-mount").innerHTML = '<div class="session-empty">Loading Scratch projects...</div>';
    } else if (loadError) {
      wrapper.querySelector(".leaderboard-mount").innerHTML = `<div class="warning-box clip-btn">Could not load Scratch projects: ${SA.escapeHTML(loadError)}</div>`;
    } else {
      SA.mountProjectLeaderboard(wrapper.querySelector(".leaderboard-mount"), category, projects);
    }
  }

  async function loadProjects() {
    const supabase = saGetSupabaseClient();
    if (!supabase) {
      loading = false;
      loadError = "Supabase is not configured for this page.";
      renderBoard();
      return;
    }

    const { data, error } = await supabase.from("scratch_projects").select("*");
    loading = false;
    if (error) loadError = error.message;
    else projects = data || [];
    renderBoard();
  }

  renderTabs();
  renderBoard();
  loadProjects();
})();
