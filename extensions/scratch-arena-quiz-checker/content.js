const SOURCE = "scratch-arena-quiz-checker";

const script = document.createElement("script");
script.src = chrome.runtime.getURL("checker.js");
script.onload = () => script.remove();
(document.head || document.documentElement).appendChild(script);

const style = document.createElement("style");
style.textContent = `
  #scratch-arena-quiz-panel { all: initial; position: fixed; top: 80px; right: 20px; z-index: 2147483647; width: 390px; max-height: calc(100vh - 100px); overflow: hidden; color: #182b2a; background: #f4f7f0; border: 1px solid #cbd8cc; border-radius: 12px; box-shadow: 0 8px 28px rgba(24, 43, 42, .22); font-family: ui-rounded, "Avenir Next", "Segoe UI", sans-serif; }
  #scratch-arena-quiz-panel * { box-sizing: border-box; }
  #scratch-arena-quiz-panel.is-collapsed { width: auto; border-radius: 24px; }
  #scratch-arena-quiz-panel.is-collapsed .sa-content { display: none; }
  .sa-header { display: flex; align-items: center; gap: 10px; padding: 13px 14px; background: #f4f7f0; }
  .sa-mark { display: grid; width: 34px; height: 34px; flex: 0 0 34px; place-items: center; color: #fff; background: #117c67; border-radius: 9px 9px 9px 3px; font-weight: 800; }
  .sa-heading { min-width: 0; flex: 1; }
  .sa-title { margin: 0; font-size: 16px; font-weight: 800; line-height: 1.2; }
  .sa-subtitle { margin: 3px 0 0; color: #63736c; font-size: 11px; }
  .sa-collapse { display: grid; width: 30px; height: 30px; place-items: center; color: #34534b; background: transparent; border: 0; border-radius: 50%; cursor: pointer; font-size: 18px; line-height: 1; }
  .sa-collapse:hover { background: #dfe9df; }
  .sa-content { padding: 0 14px 14px; }
  .sa-start { width: 100%; min-height: 40px; color: white; background: #117c67; border: 0; border-radius: 6px; cursor: pointer; font: inherit; font-weight: 700; }
  .sa-start:hover { background: #0c6655; }
  .sa-start:disabled { cursor: wait; opacity: .65; }
  .sa-summary { display: flex; align-items: center; gap: 8px; margin: 12px 0 7px; color: #586b63; font-size: 12px; }
  .sa-summary[data-state="pass"] { color: #117c67; }
  .sa-summary[data-state="fail"] { color: #a83e37; }
  .sa-summary-mark { display: grid; width: 19px; height: 19px; place-items: center; background: #e4ebe2; border-radius: 50%; font-size: 11px; font-weight: 800; }
  .sa-summary[data-state="pass"] .sa-summary-mark { color: #fff; background: #16805d; }
  .sa-summary[data-state="fail"] .sa-summary-mark { color: #fff; background: #b54e46; }
  .sa-results { max-height: min(440px, calc(100vh - 235px)); overflow: auto; padding-right: 3px; }
  .sa-group { padding: 10px 1px 7px; border-top: 1px solid #d6dfd6; }
  .sa-group-heading { display: flex; min-width: 0; align-items: center; gap: 8px; margin-bottom: 3px; }
  .sa-group-kind { display: grid; width: 27px; height: 27px; flex: 0 0 27px; place-items: center; color: #116c5d; background: #dbeee5; border-radius: 6px 6px 6px 2px; font-size: 9px; font-weight: 800; }
  .sa-group[data-kind="stage"] .sa-group-kind { color: #81551c; background: #f3e9d5; }
  .sa-group-name { min-width: 0; flex: 1; overflow-wrap: anywhere; font-size: 13px; font-weight: 800; }
  .sa-group-count { flex-shrink: 0; color: #68776f; font-size: 10px; font-variant-numeric: tabular-nums; }
  .sa-group-count[data-state="pass"] { color: #117c67; }
  .sa-group-count[data-state="fail"] { color: #a83e37; }
  .sa-result { display: grid; grid-template-columns: 17px minmax(0, 1fr); gap: 7px; padding: 7px 3px 7px 35px; border-bottom: 1px solid #e7ece6; }
  .sa-result:last-child { border-bottom: 0; }
  .sa-icon { display: grid; width: 16px; height: 16px; place-items: center; color: #fff; background: #b54e46; border-radius: 50%; font-size: 10px; font-weight: 800; }
  .sa-result.pass .sa-icon { background: #16805d; }
  .sa-label { font-size: 11px; font-weight: 700; line-height: 1.35; }
  .sa-detail { margin-top: 2px; color: #67756e; font-size: 10px; line-height: 1.4; }
  .sa-empty { padding: 13px 10px; color: #67756e; background: #fff; border: 1px solid #dce5dc; font-size: 12px; }
`;
document.documentElement.appendChild(style);

const panel = document.createElement("aside");
panel.id = "scratch-arena-quiz-panel";
panel.setAttribute("aria-label", "Scratch Arena Quiz Checker");
panel.innerHTML = `
  <div class="sa-header">
    <div class="sa-mark" aria-hidden="true">SA</div>
    <div class="sa-heading">
      <h1 class="sa-title">Scratch Arena Quiz Checker</h1>
      <p class="sa-subtitle">檢查目前 Scratch 專案是否符合要求</p>
    </div>
    <button class="sa-collapse" type="button" aria-label="收合面板" title="收合面板">−</button>
  </div>
  <div class="sa-content">
    <button class="sa-start" type="button">開始檢查</button>
    <div class="sa-summary" role="status" data-state="idle"><span class="sa-summary-mark" aria-hidden="true">i</span><span>尚未檢查專案</span></div>
    <div class="sa-results" aria-live="polite"><div class="sa-empty">按下「開始檢查」來分析目前的 Scratch 專案。</div></div>
  </div>
`;
document.documentElement.appendChild(panel);

const startButton = panel.querySelector(".sa-start");
const summary = panel.querySelector(".sa-summary");
const results = panel.querySelector(".sa-results");
const collapseButton = panel.querySelector(".sa-collapse");

collapseButton.addEventListener("click", () => {
  const collapsed = panel.classList.toggle("is-collapsed");
  collapseButton.textContent = collapsed ? "+" : "−";
  collapseButton.setAttribute("aria-label", collapsed ? "展開面板" : "收合面板");
  collapseButton.title = collapsed ? "展開面板" : "收合面板";
});

startButton.addEventListener("click", runCheck);

function runCheck() {
  startButton.disabled = true;
  setSummary("正在檢查 Scratch 專案…", "idle", "…");
  results.replaceChildren();

  let timeoutId;
  const handleResult = (event) => {
    if (event.source !== window || event.data?.source !== SOURCE || event.data.type !== "CHECK_RESULT") return;
    window.removeEventListener("message", handleResult);
    clearTimeout(timeoutId);
    renderResult(event.data.result);
  };

  window.addEventListener("message", handleResult);
  timeoutId = setTimeout(() => {
    window.removeEventListener("message", handleResult);
    showError("無法取得 Scratch 專案資料，請重新載入頁面後再試。");
  }, 8000);
  window.postMessage({ source: SOURCE, type: "RUN_CHECK" }, "*");
}

function renderResult(response) {
  if (!response || response.error) {
    showError(response?.error || "檢查失敗，請稍後再試。");
    return;
  }

  const allChecks = response.groups.flatMap((group) => group.checks);
  const passedCount = allChecks.filter((check) => check.passed).length;
  setSummary(response.passed ? `檢查通過 · ${passedCount}/${allChecks.length}` : `有項目未通過 · ${passedCount}/${allChecks.length}`, response.passed ? "pass" : "fail", response.passed ? "✓" : "!");

  response.groups.forEach((group) => {
    const section = document.createElement("section");
    section.className = "sa-group";
    section.dataset.kind = group.type;

    const heading = document.createElement("div");
    heading.className = "sa-group-heading";
    const kind = document.createElement("span");
    kind.className = "sa-group-kind";
    kind.textContent = group.type === "stage" ? "ST" : "SP";
    const name = document.createElement("span");
    name.className = "sa-group-name";
    name.textContent = group.name;
    const groupPassed = group.checks.filter((check) => check.passed).length;
    const count = document.createElement("span");
    count.className = "sa-group-count";
    count.dataset.state = groupPassed === group.checks.length ? "pass" : "fail";
    count.textContent = `${groupPassed}/${group.checks.length}`;
    heading.append(kind, name, count);
    section.append(heading);

    group.checks.forEach((check) => {
      const item = document.createElement("div");
      item.className = `sa-result ${check.passed ? "pass" : "fail"}`;
      const icon = document.createElement("span");
      icon.className = "sa-icon";
      icon.setAttribute("aria-label", check.passed ? "通過" : "未通過");
      icon.textContent = check.passed ? "✓" : "×";
      const content = document.createElement("div");
      const label = document.createElement("div");
      label.className = "sa-label";
      label.textContent = check.label;
      const detail = document.createElement("div");
      detail.className = "sa-detail";
      detail.textContent = check.detail;
      content.append(label, detail);
      item.append(icon, content);
      section.append(item);
    });
    results.append(section);
  });
  startButton.disabled = false;
}

function showError(message) {
  setSummary("檢查失敗", "fail", "!");
  const item = document.createElement("div");
  item.className = "sa-empty";
  item.textContent = message;
  results.replaceChildren(item);
  startButton.disabled = false;
}

function setSummary(message, state, mark) {
  summary.dataset.state = state;
  const icon = document.createElement("span");
  icon.className = "sa-summary-mark";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = mark;
  const text = document.createElement("span");
  text.textContent = message;
  summary.replaceChildren(icon, text);
}
