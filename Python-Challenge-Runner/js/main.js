(async function () {
  const DEFAULT_CODE = `# Welcome! Press Run to try this program.
name = "Python"
for i in range(3):
    print("Hello,", name, i)
`;

  async function loadChallenges() {
    if (Array.isArray(window.CHALLENGES_DATA)) {
      return window.CHALLENGES_DATA;
    }
    try {
      const res = await fetch("data/challenges.json");
      if (!res.ok) throw new Error(res.status);
      return await res.json();
    } catch (err) {
      console.error("Could not load challenges:", err);
      return [];
    }
  }

  const $ = (id) => document.getElementById(id);
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage blocked in iframe */ } },
    remove(k) { try { localStorage.removeItem(k); } catch { /* storage blocked in iframe */ } },
  };

  const PROGRESS_KEY = "solvedChallenges";
  const loadSolved = () => {
    try {
      const parsed = JSON.parse(store.get(PROGRESS_KEY) || "[]");
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set();
    }
  };
  const solved = loadSolved();
  const saveSolved = () => store.set(PROGRESS_KEY, JSON.stringify([...solved]));

  const params = new URLSearchParams(location.search);
  let theme = params.get("theme") || store.get("theme") || "dark";
  let fontSize = Number(store.get("fontSize")) || 16;
  document.documentElement.dataset.theme = theme;

  const term = new Terminal($("terminal"));
  let current = null; // selected challenge
  let activeTab = "output";
  let busy = false;
  let pythonReady = false;

  const runner = new Runner({
    onOutput: (text, stream) => term.write(text, stream),
    onReady: () => { pythonReady = true; updateUi(); },
  });

  const editor = await createEditor($("editor"), {
    code: DEFAULT_CODE,
    theme,
    fontSize,
  });
  const dbg = new DebuggerView(editor);
  const errorMarks = editor.createDecorationsCollection();

  function updateUi() {
    $("btn-run").disabled = $("btn-debug").disabled = busy || !pythonReady;
    $("btn-test").disabled = busy || !pythonReady || !current?.tests?.length;
    $("btn-test").title = current ? "Check your code against the challenge tests" : "Pick a challenge to unlock tests";
    $("btn-stop").disabled = !busy;
    $("status").textContent = busy ? "Running…" : pythonReady ? "Ready" : "Loading Python…";
  }

  function showTab(name) {
    activeTab = name;
    for (const t of ["output", "debugger", "tests"]) {
      $("tab-" + t).classList.toggle("active", t === name);
      $("panel-" + t).classList.toggle("hidden", t !== name);
    }
    if (name === "tests" && !$("tests-results").hasChildNodes()) {
      renderTests($("tests-results"), current?.tests || [], null);
    }
    dbg.setActive(name === "debugger");
  }

  function clearActivePanel() {
    if (activeTab === "output") {
      term.clear();
    } else if (activeTab === "debugger") {
      dbg.clear();
      dbg.setActive(true);
    } else if (activeTab === "tests") {
      renderTests($("tests-results"), current?.tests || [], null);
    }
  }

  function downloadCode() {
    const slug = (current?.name || "main")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "") || "main";
    const blob = new Blob([editor.getValue()], { type: "text/x-python;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}.py`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function uploadCode(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      editor.setValue(String(reader.result ?? ""));
      dbg.clear();
      errorMarks.clear();
      renderTests($("tests-results"), current?.tests || [], null);
    };
    reader.readAsText(file);
  }

  async function execute(debug, presetInputs = []) {
    if (busy || !pythonReady) return;
    busy = true;
    updateUi();
    dbg.clear();
    errorMarks.clear();
    showTab("output");
    const code = editor.getValue();
    const inputs = [...presetInputs];

    try {
      for (;;) {
        term.clear();
        const result = await runner.run(code, inputs, debug);
        if (result.needInput) {
          const answer = await term.readLine();
          if (answer === null) throw new Error("stopped");
          inputs.push(answer);
          continue;
        }
        if (result.errorLine) {
          errorMarks.set([{
            range: new window.monaco.Range(result.errorLine, 1, result.errorLine, 1),
            options: { isWholeLine: true, className: "error-line" },
          }]);
        }
        if (debug) {
          dbg.load(code, result);
          showTab("debugger");
        }
        break;
      }
    } catch (err) {
      if (err.message === "stopped") term.write("\n[Program stopped]\n", "info");
      else term.write("\n" + err.message + "\n", "stderr");
    } finally {
      busy = false;
      updateUi();
    }
  }

  async function runTests() {
    const tests = current?.tests;
    if (busy || !pythonReady || !tests?.length) return;
    busy = true;
    updateUi();
    dbg.clear();
    errorMarks.clear();
    showTab("tests");
    const code = editor.getValue();
    try {
      const result = await runner.check(code, tests);
      if (result.errorLine) {
        errorMarks.set([{
          range: new window.monaco.Range(result.errorLine, 1, result.errorLine, 1),
          options: { isWholeLine: true, className: "error-line" },
        }]);
      }
      if (!result.error && result.results?.every((r) => r.passed)) {
        solved.add(current.name);
        saveSolved();
      }
      renderTests($("tests-results"), tests, result, (inputs) => execute(true, inputs));
    } catch (err) {
      $("tests-results").textContent = err.message === "stopped" ? "Tests stopped." : err.message;
    } finally {
      busy = false;
      updateUi();
    }
  }

  function stop() {
    if (!busy) return;
    pythonReady = false; // the worker restarts; onReady re-enables the buttons
    term.cancelInput();
    runner.stop();
  }

  $("btn-run").onclick = () => execute(false);
  $("btn-debug").onclick = () => execute(true);
  $("btn-test").onclick = runTests;
  $("btn-stop").onclick = stop;
  $("btn-clear").onclick = clearActivePanel;
  $("btn-download").onclick = downloadCode;
  $("btn-upload").onclick = () => {
    const input = $("file-upload");
    input.value = "";
    input.click();
  };
  $("file-upload").onchange = (e) => uploadCode(e.target.files?.[0]);

  $("tab-output").onclick = () => showTab("output");
  $("tab-debugger").onclick = () => showTab("debugger");
  $("tab-tests").onclick = () => showTab("tests");

  editor.addCommand(window.monaco.KeyMod.CtrlCmd | window.monaco.KeyCode.Enter, () => execute(false));
  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      downloadCode();
    }
  });

  // Code is saved per challenge (keyed by name); unchanged starter code isn't stored,
  // so later edits to a challenge's starter text still reach students.
  const codeKey = (c) => (c ? "code:" + c.name : "code");
  editor.onDidChangeModelContent(() => {
    const code = editor.getValue();
    if (current && code === current.code) store.remove(codeKey(current));
    else store.set(codeKey(current), code);
    errorMarks.clear();
  });

  const select = $("examples");
  const challenges = await loadChallenges();
  challenges.forEach((c, i) => select.add(new Option(c.name, i)));
  current = challenges[Number(store.get("challenge"))] ?? challenges[0] ?? null;

  function showChallenge(challenge) {
    current = challenge;
    if (current) select.value = challenges.indexOf(current);
    store.set("challenge", select.value);
    editor.setValue(store.get(codeKey(current)) ?? current?.code ?? store.get("code") ?? DEFAULT_CODE);
    dbg.clear();
    errorMarks.clear();
    renderTests($("tests-results"), current?.tests || [], null);
    updateUi();
  }

  function renderProgress() {
    const list = $("progress-list");
    list.textContent = "";
    const solvedCount = challenges.filter((c) => solved.has(c.name)).length;
    $("progress-summary").textContent = `${solvedCount} of ${challenges.length} solved`;

    challenges.forEach((c) => {
      const isSolved = solved.has(c.name);
      const item = document.createElement("button");
      item.type = "button";
      item.className = isSolved ? "progress-item pass" : "progress-item";
      item.title = `Jump to ${c.name}`;
      item.onclick = () => {
        showChallenge(c);
        progressDialog.close();
      };

      const name = document.createElement("span");
      name.className = "progress-name";
      name.textContent = c.name;

      const badge = document.createElement("span");
      badge.className = isSolved ? "progress-badge tp-status pass" : "progress-badge status";
      badge.textContent = isSolved ? "✔ Solved" : "Not solved";

      item.append(name, badge);
      list.appendChild(item);
    });
  }

  const progressDialog = $("progress-dialog");
  $("btn-progress").onclick = () => {
    renderProgress();
    progressDialog.showModal();
  };
  $("btn-progress-done").onclick = () => progressDialog.close();
  $("btn-progress-reset").onclick = () => {
    if (!confirm("Reset all student progress? This cannot be undone.")) return;
    solved.clear();
    store.remove(PROGRESS_KEY);
    renderProgress();
  };

  select.onchange = () => showChallenge(challenges[Number(select.value)] ?? null);
  $("btn-reset").onclick = () => {
    if (!current) return;
    if (confirm("Start this challenge again? Your code for it will be replaced.")) editor.setValue(current.code);
  };
  showChallenge(current);

  function setFont(size) {
    fontSize = Math.max(10, Math.min(32, size));
    editor.updateOptions({ fontSize });
    store.set("fontSize", fontSize);
  }
  $("btn-font-up").onclick = () => setFont(fontSize + 2);
  $("btn-font-down").onclick = () => setFont(fontSize - 2);
  $("btn-theme").onclick = () => {
    theme = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    window.monaco.editor.setTheme(theme === "light" ? "vs" : "vs-dark");
    store.set("theme", theme);
  };

  updateUi();
})();