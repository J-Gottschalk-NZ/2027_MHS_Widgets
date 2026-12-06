/**
 * js/app.js
 * Main controller for the Python Debugging Studio.
 */

(function () {
  const STORAGE_KEY_PREFIX = "py_debug_studio_v1_";

  const state = {
    exercises: {},
    currentExerciseKey: "default",
    worker: null,
    isPythonReady: false,
    pendingMode: "run",
    collectedInputs: [],
    isStepMode: false,
    traceSteps: [],
    currentStepIdx: 0
  };

  const el = {
    btnRun: document.getElementById("btn-run"),
    btnStep: document.getElementById("btn-step"),
    btnStop: document.getElementById("btn-stop"),
    btnReset: document.getElementById("btn-reset"),
    btnClearConsole: document.getElementById("btn-clear-console"),
    exerciseSelect: document.getElementById("exercise-select"),
    exerciseTitle: document.getElementById("exercise-title"),
    exerciseInstructions: document.getElementById("exercise-instructions"),
    btnToggleHint: document.getElementById("btn-toggle-hint"),
    hintDrawer: document.getElementById("exercise-hint-drawer"),
    stepperBar: document.getElementById("stepper-bar"),
    stepFirst: document.getElementById("step-first"),
    stepPrev: document.getElementById("step-prev"),
    stepNext: document.getElementById("step-next"),
    stepLast: document.getElementById("step-last"),
    stepCounter: document.getElementById("step-counter"),
    stepExplanation: document.getElementById("step-explanation"),
    stepExit: document.getElementById("step-exit"),
    consoleOutput: document.getElementById("console-output"),
    inputBar: document.getElementById("input-bar"),
    inputPromptLabel: document.getElementById("input-prompt-label"),
    inputField: document.getElementById("input-field"),
    inputSubmit: document.getElementById("input-submit"),
    variablesBody: document.getElementById("variables-body"),
    toast: document.getElementById("toast")
  };

  let editorManager = null;

  /* ==========================================================================
     SAFE STORAGE HELPERS (Avoids SecurityError on strict file:// origins)
     ========================================================================== */
  function safeGetStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeSetStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_) {
      // Ignore storage errors under restricted file:// policies
    }
  }

  function safeRemoveStorage(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (_) {
      // Ignore storage errors under restricted file:// policies
    }
  }

  /* ==========================================================================
     1. INITIALIZATION & EXERCISE LOADER
     ========================================================================== */
  async function bootstrap() {
    // Bind UI controls immediately so buttons are always responsive
    bindUIEvents();

    await loadExercises();

    const initialKey = state.exercises.debug01 ? "debug01" : Object.keys(state.exercises)[0];
    const initialExercise = state.exercises[initialKey] || {
      title: "Try Python",
      instructions: "Write some Python code and click Run.",
      code: 'print("Hello from Python!")',
      hint: ""
    };

    editorManager = new window.CodeEditorManager("editor-container", {
      onRunShortcut: () => {
        if (state.isPythonReady && !state.isStepMode) startExecution("run");
      },
      onExitStepMode: () => {
        if (state.isStepMode) exitStepMode();
      },
      onContentChange: (newCode) => {
        safeSetStorage(STORAGE_KEY_PREFIX + state.currentExerciseKey, newCode);
      }
    });

    await editorManager.init(initialExercise.code);
    selectExercise(initialKey, false);

    initWorker();
  }

  async function loadExercises() {
    if (window.location.protocol !== "file:") {
      try {
        const res = await fetch("exercises.json");
        if (res.ok) {
          state.exercises = await res.json();
        }
      } catch (err) {
        console.warn("fetch('exercises.json') unavailable, using local fallback:", err);
      }
    }

    if (!state.exercises || Object.keys(state.exercises).length === 0) {
      state.exercises = window.EXERCISES_FALLBACK || {
        default: {
          title: "Try Python",
          instructions: "Write some Python code and click Run.",
          code: 'print("Hello from Python!")',
          hint: ""
        }
      };
    }

    el.exerciseSelect.innerHTML = Object.entries(state.exercises)
      .map(([key, item]) => `<option value="${escapeHtml(key)}">${escapeHtml(item.title)}</option>`)
      .join("");
  }

  function selectExercise(key, useSavedDraft = true) {
    const ex = state.exercises[key];
    if (!ex) return;

    exitStepMode();
    el.inputBar.classList.remove("active");
    state.collectedInputs = [];
    state.currentExerciseKey = key;
    el.exerciseSelect.value = key;
    el.exerciseTitle.textContent = ex.title;
    el.exerciseInstructions.textContent = ex.instructions || "";

    el.hintDrawer.classList.remove("visible");
    el.btnToggleHint.textContent = "💡 Show Hint";
    if (ex.hint && ex.hint.trim().length > 0) {
      el.btnToggleHint.style.display = "inline-flex";
      el.hintDrawer.textContent = `💡 Hint: ${ex.hint}`;
    } else {
      el.btnToggleHint.style.display = "none";
      el.hintDrawer.textContent = "";
    }

    const saved = useSavedDraft ? safeGetStorage(STORAGE_KEY_PREFIX + key) : null;
    if (editorManager) {
      editorManager.setValue(saved !== null ? saved : ex.code);
    }

    clearConsole();
    resetVariablesTable();
  }

  function resetCurrentExercise() {
    const key = state.currentExerciseKey || el.exerciseSelect.value;
    if (!key || !state.exercises[key]) return;

    safeRemoveStorage(STORAGE_KEY_PREFIX + key);
    selectExercise(key, false);
    showToast("Exercise reset to original code");
  }

  function clearConsole() {
    if (el.consoleOutput) {
      el.consoleOutput.innerHTML = "";
    }
    if (el.inputBar) {
      el.inputBar.classList.remove("active");
    }
  }

  function resetVariablesTable() {
    if (el.variablesBody) {
      el.variablesBody.innerHTML = `<tr><td colspan="3" class="empty-vars">Run or Step through code to inspect variables...</td></tr>`;
    }
  }

  /* ==========================================================================
     2. WEB WORKER LIFECYCLE
     ========================================================================== */
  function initWorker() {
    if (state.worker) state.worker.terminate();
    state.worker = window.createPythonWorker();

    state.worker.onmessage = (event) => {
      const { type, payload, error } = event.data;
      if (type === "ready") {
        state.isPythonReady = true;
        setRunningState(false);
      } else if (type === "init_error") {
        appendConsole(`Failed to initialize Python runtime: ${error}`, "log-stderr");
      } else if (type === "run_result") {
        handleRunResult(payload);
      } else if (type === "trace_result") {
        handleTraceResult(payload);
      }
    };
  }

  function startExecution(mode, resetInputs = true) {
    if (!state.isPythonReady || !editorManager) return;
    exitStepMode();
    el.inputBar.classList.remove("active");

    if (resetInputs) {
      state.collectedInputs = [];
      clearConsole();
    }

    state.pendingMode = mode;
    setRunningState(true);

    state.worker.postMessage({
      type: mode,
      code: editorManager.getValue(),
      inputs: state.collectedInputs
    });
  }

  /* ==========================================================================
     3. RUN & STEP-THROUGH HANDLERS
     ========================================================================== */
  function handleRunResult(payload) {
    if (payload.error && payload.error.need_input) {
      renderStdout(payload.stdout);
      promptForInput(payload.error.prompt);
      return;
    }

    setRunningState(false);
    clearConsole();

    if (payload.stdout) renderStdout(payload.stdout);

    if (payload.error && payload.error.traceback) {
      renderFriendlyError(payload.error.traceback);
    } else if (!payload.stdout) {
      appendConsole("(Program finished with no output)", "log-system");
    }

    renderVariablesTable(payload.vars, []);
  }

  function handleTraceResult(payload) {
    if (payload.error && payload.error.need_input) {
      const lastStdout = payload.steps.length
        ? payload.steps[payload.steps.length - 1].stdout
        : "";
      renderStdout(lastStdout);
      promptForInput(payload.error.prompt);
      return;
    }

    setRunningState(false);

    if (payload.error && payload.error.traceback && payload.steps.length === 0) {
      clearConsole();
      renderFriendlyError(payload.error.traceback);
      return;
    }

    state.traceSteps = payload.steps;
    if (payload.error && payload.error.traceback) {
      const lastStep = state.traceSteps[state.traceSteps.length - 1];
      state.traceSteps.push({
        line: extractErrorLine(payload.error.traceback),
        stdout: lastStep ? lastStep.stdout : "",
        vars: lastStep ? lastStep.vars : [],
        focus: null,
        explanation: "An error occurred on this line.",
        error: payload.error.traceback
      });
    }

    if (state.traceSteps.length === 0) {
      appendConsole("(Nothing to step through — add some code first!)", "log-system");
      return;
    }

    state.isStepMode = true;
    state.currentStepIdx = 0;
    editorManager.setReadOnly(true);
    el.stepperBar.classList.add("active");
    renderCurrentStep();
  }

  function renderCurrentStep() {
    const step = state.traceSteps[state.currentStepIdx];
    const prevVars =
      state.currentStepIdx > 0 ? state.traceSteps[state.currentStepIdx - 1].vars : [];

    el.stepCounter.textContent = `Step ${state.currentStepIdx + 1} / ${state.traceSteps.length}`;
    el.stepExplanation.innerHTML = step.explanation || "";

    el.stepFirst.disabled = state.currentStepIdx === 0;
    el.stepPrev.disabled = state.currentStepIdx === 0;
    el.stepNext.disabled = state.currentStepIdx === state.traceSteps.length - 1;
    el.stepLast.disabled = state.currentStepIdx === state.traceSteps.length - 1;

    clearConsole();
    if (step.stdout) renderStdout(step.stdout);
    if (step.error) {
      renderFriendlyError(step.error);
    } else if (step.line === null) {
      appendConsole("\n✓ Program finished.", "log-system");
    }

    if (step.line) {
      editorManager.highlightStep(
        step.line,
        step.error ? "error-step-line" : "active-step-line",
        step.focus
      );
    } else {
      editorManager.clearHighlights();
    }

    renderVariablesTable(step.vars, prevVars);
  }

  function stepForward() {
    if (!state.isStepMode) return;
    if (state.currentStepIdx < state.traceSteps.length - 1) {
      state.currentStepIdx++;
      renderCurrentStep();
    }
  }

  function stepBackward() {
    if (!state.isStepMode) return;
    if (state.currentStepIdx > 0) {
      state.currentStepIdx--;
      renderCurrentStep();
    }
  }

  function exitStepMode() {
    if (!state.isStepMode && !el.stepperBar.classList.contains("active")) return;
    state.isStepMode = false;
    el.stepperBar.classList.remove("active");
    if (editorManager) {
      editorManager.setReadOnly(false);
      editorManager.clearHighlights();
    }
  }

  /* ==========================================================================
     4. INPUT HANDLING, VARIABLES TABLE & ERROR TRANSLATION
     ========================================================================== */
  function promptForInput(promptText) {
    el.inputPromptLabel.textContent = promptText || "Input:";
    el.inputField.value = "";
    el.inputBar.classList.add("active");
    el.inputField.focus();
  }

  function submitUserInput() {
    const val = el.inputField.value;
    state.collectedInputs.push(val);
    el.inputBar.classList.remove("active");
    startExecution(state.pendingMode, false);
  }

  function renderVariablesTable(vars, prevVars) {
    if (!vars || vars.length === 0) {
      el.variablesBody.innerHTML = `<tr><td colspan="3" class="empty-vars">No variables created yet.</td></tr>`;
      return;
    }

    const prevMap = new Map((prevVars || []).map((v) => [v.name, v.value]));

    el.variablesBody.innerHTML = vars
      .map((v) => {
        const changed = !prevMap.has(v.name) || prevMap.get(v.name) !== v.value;
        return `
          <tr class="${changed ? "var-changed" : ""}">
            <td><strong>${escapeHtml(v.name)}</strong></td>
            <td>${escapeHtml(v.value)}</td>
            <td><span class="type-pill">${escapeHtml(v.type)}</span></td>
          </tr>
        `;
      })
      .join("");
  }

  function extractErrorLine(traceback) {
    const matches = [...traceback.matchAll(/File "<student_code>", line (\d+)/g)];
    return matches.length ? parseInt(matches[matches.length - 1][1], 10) : null;
  }

  function getBeginnerHint(traceback) {
    if (traceback.includes("SyntaxError")) {
      return "Python couldn't understand the grammar on that line. Check for missing colons (:), mismatched quotes (\" or '), or unclosed parentheses ).";
    }
    if (traceback.includes("IndentationError")) {
      return "Check your spaces at the start of the line. Lines inside an if, for, or while block must be indented evenly (4 spaces).";
    }
    if (traceback.includes("NameError")) {
      return "Python doesn't recognize a variable or function name. Check for spelling typos, capitalization, or reserved keywords.";
    }
    if (traceback.includes("TypeError")) {
      return "You tried to combine incompatible types (for example, adding text and a number with +). Try str(), int(), or an f-string.";
    }
    if (traceback.includes("IndexError")) {
      return "Your list index is out of range. Remember list indexes start at 0 and end at len(list) - 1.";
    }
    if (traceback.includes("ZeroDivisionError")) {
      return "You tried to divide a number by zero.";
    }
    return null;
  }

  function renderFriendlyError(traceback) {
    const idx = traceback.indexOf('File "<student_code>"');
    const cleanTrace =
      idx !== -1 ? "Traceback (most recent call last):\n  " + traceback.slice(idx) : traceback;

    appendConsole(cleanTrace, "log-stderr");

    const autoHint = getBeginnerHint(cleanTrace);
    if (autoHint) {
      const hintEl = document.createElement("div");
      hintEl.className = "log-hint";
      hintEl.textContent = "💡 " + autoHint;
      el.consoleOutput.appendChild(hintEl);
    }

    const errLine = extractErrorLine(cleanTrace);
    if (errLine && editorManager) {
      editorManager.highlightStep(errLine, "error-step-line");
    }
  }

  /* ==========================================================================
     5. UI EVENT LISTENERS & HELPERS
     ========================================================================== */
  function bindUIEvents() {
    el.btnRun.addEventListener("click", () => startExecution("run"));
    el.btnStep.addEventListener("click", () => startExecution("trace"));

    el.btnStop.addEventListener("click", () => {
      state.isPythonReady = false;
      el.inputBar.classList.remove("active");
      setRunningState(false);
      appendConsole("\n⏹ Execution stopped by user.", "log-stderr");
      initWorker();
    });

    el.exerciseSelect.addEventListener("change", (e) => {
      selectExercise(e.target.value, true);
    });

    el.btnToggleHint.addEventListener("click", () => {
      const isVisible = el.hintDrawer.classList.toggle("visible");
      el.btnToggleHint.textContent = isVisible ? "💡 Hide Hint" : "💡 Show Hint";
    });

    el.stepFirst.addEventListener("click", () => {
      state.currentStepIdx = 0;
      renderCurrentStep();
    });
    el.stepPrev.addEventListener("click", stepBackward);
    el.stepNext.addEventListener("click", stepForward);
    el.stepLast.addEventListener("click", () => {
      state.currentStepIdx = state.traceSteps.length - 1;
      renderCurrentStep();
    });
    el.stepExit.addEventListener("click", exitStepMode);

    document.addEventListener("keydown", (e) => {
      if (!state.isStepMode) return;
      if (document.activeElement === el.inputField) return;

      if (e.key === "Escape") {
        e.preventDefault();
        exitStepMode();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepForward();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepBackward();
      }
    });

    el.inputSubmit.addEventListener("click", submitUserInput);
    el.inputField.addEventListener("keydown", (e) => {
      if (e.key === "Enter") submitUserInput();
    });

    if (el.btnReset) {
      el.btnReset.addEventListener("click", resetCurrentExercise);
    }

    if (el.btnClearConsole) {
      el.btnClearConsole.addEventListener("click", () => {
        clearConsole();
        showToast("Console cleared");
      });
    }

    document.getElementById("btn-copy").addEventListener("click", async () => {
      if (!editorManager) return;
      await navigator.clipboard.writeText(editorManager.getValue());
      showToast("Code copied to clipboard!");
    });

    document.getElementById("btn-download").addEventListener("click", () => {
      if (!editorManager) return;
      const code = editorManager.getValue();
      const filename = `${state.currentExerciseKey}.py`;
      const blob = new Blob([code], { type: "text/x-python;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`Downloaded ${filename}`);
    });

    const fileInput = document.getElementById("file-input");
    document.getElementById("btn-import").addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        exitStepMode();
        if (editorManager) editorManager.setValue(ev.target.result);
        showToast(`Loaded ${file.name}`);
      };
      reader.readAsText(file);
      fileInput.value = "";
    });
  }

  function setRunningState(running) {
    el.btnRun.disabled = running || !state.isPythonReady;
    el.btnStep.disabled = running || !state.isPythonReady;
    el.btnStop.style.display = running ? "inline-flex" : "none";
  }

  function renderStdout(text) {
    if (text) appendConsole(text, "log-stdout");
  }

  function appendConsole(text, className) {
    const span = document.createElement("span");
    span.className = className;
    span.textContent = text;
    el.consoleOutput.appendChild(span);
    el.consoleOutput.scrollTop = el.consoleOutput.scrollHeight;
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add("show");
    setTimeout(() => el.toast.classList.remove("show"), 2200);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  bootstrap();
})();