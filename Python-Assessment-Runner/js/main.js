(async function () {
  const DEFAULT_CODE = `# Write your assessment code below\n`;
  const STORAGE_KEY = "assessment_code";

  const $ = (id) => document.getElementById(id);
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage blocked in iframe */ } },
    remove(k) { try { localStorage.removeItem(k); } catch { /* storage blocked in iframe */ } },
  };

  const params = new URLSearchParams(location.search);
  let theme = params.get("theme") || store.get("theme") || "dark";
  let fontSize = Number(store.get("fontSize")) || 16;
  document.documentElement.dataset.theme = theme;

  const term = new Terminal($("terminal"));
  let activeTab = "output";
  let busy = false;
  let pythonReady = false;

  const runner = new Runner({
    onOutput: (text, stream) => term.write(text, stream),
    onReady: () => { pythonReady = true; updateUi(); },
  });

  const editor = await createEditor($("editor"), {
    code: store.get(STORAGE_KEY) ?? DEFAULT_CODE,
    theme,
    fontSize,
  });
  const dbg = new DebuggerView(editor);
  const errorMarks = editor.createDecorationsCollection();

  function updateUi() {
    $("btn-run").disabled = $("btn-debug").disabled = busy || !pythonReady;
    $("btn-stop").disabled = !busy;
    $("status").textContent = busy ? "Running…" : pythonReady ? "Ready" : "Loading Python…";
  }

  function showTab(name) {
    activeTab = name;
    for (const t of ["output", "debugger"]) {
      $("tab-" + t).classList.toggle("active", t === name);
      $("panel-" + t).classList.toggle("hidden", t !== name);
    }
    dbg.setActive(name === "debugger");
  }

  function clearActivePanel() {
    if (activeTab === "output") {
      term.clear();
    } else if (activeTab === "debugger") {
      dbg.clear();
      dbg.setActive(true);
    }
  }

  function downloadCode() {
    const blob = new Blob([editor.getValue()], { type: "text/x-python;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "assessment.py";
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
    };
    reader.readAsText(file);
  }

  async function execute(debug) {
    if (busy || !pythonReady) return;
    busy = true;
    updateUi();
    dbg.clear();
    errorMarks.clear();
    showTab("output");
    const code = editor.getValue();
    const inputs = [];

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

  function stop() {
    if (!busy) return;
    pythonReady = false;
    term.cancelInput();
    runner.stop();
  }

  $("btn-run").onclick = () => execute(false);
  $("btn-debug").onclick = () => execute(true);
  $("btn-stop").onclick = stop;
  $("btn-clear").onclick = clearActivePanel;
  $("btn-download").onclick = downloadCode;
  $("btn-upload").onclick = () => {
    const input = $("file-upload");
    input.value = "";
    input.click();
  };
  $("file-upload").onchange = (e) => uploadCode(e.target.files?.[0]);

  $("btn-reset").onclick = () => {
    if (confirm("Reset editor? All current code will be cleared.")) {
      store.remove(STORAGE_KEY);
      editor.setValue(DEFAULT_CODE);
      dbg.clear();
      errorMarks.clear();
      term.clear();
    }
  };

  $("tab-output").onclick = () => showTab("output");
  $("tab-debugger").onclick = () => showTab("debugger");

  editor.addCommand(window.monaco.KeyMod.CtrlCmd | window.monaco.KeyCode.Enter, () => execute(false));
  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      downloadCode();
    }
  });

  editor.onDidChangeModelContent(() => {
    const code = editor.getValue();
    if (code === DEFAULT_CODE) store.remove(STORAGE_KEY);
    else store.set(STORAGE_KEY, code);
    errorMarks.clear();
  });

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