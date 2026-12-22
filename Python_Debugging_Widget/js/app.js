/**
 * js/app.js
 * Main controller for the Debugging Challenge widget.
 */

(function () {
  const STORAGE_KEY_PREFIX = "py_debug_studio_v1_";
  const PROGRESS_KEY = "py_debug_studio_solved_v1";

  const ERROR_HINTS = [
    ["SyntaxError", "Python couldn't understand the grammar on that line. Check for missing colons (:), mismatched quotes (\" or '), or unclosed parentheses )."],
    ["IndentationError", "Check your spaces at the start of the line. Lines inside an if, for, or while block must be indented evenly (4 spaces)."],
    ["NameError", "Python doesn't recognize a variable or function name. Check for spelling typos, capitalization, or reserved keywords."],
    ["TypeError", "You tried to combine incompatible types (for example, adding text and a number with +). Try str(), int(), or an f-string."],
    ["IndexError", "Your list index is out of range. Remember list indexes start at 0 and end at len(list) - 1."],
    ["ZeroDivisionError", "You tried to divide a number by zero."]
  ];

  const state = {
    exercises: {},
    solved: new Set(),
    currentExerciseKey: "debug01",
    worker: null,
    isPythonReady: false,
    pendingMode: "run",
    collectedInputs: [],
    isStepMode: false,
    traceSteps: [],
    currentStepIdx: 0
  };

  const $ = (id) => document.getElementById(id);

  const el = {
    btnRun: $("btn-run"),
    btnCheck: $("btn-check"),
    btnStep: $("btn-step"),
    btnStop: $("btn-stop"),
    btnReset: $("btn-reset"),
    btnNextProblem: $("btn-next-problem"),
    btnClearConsole: $("btn-clear-console"),
    btnProgress: $("btn-progress"),
    progressLabel: $("progress-label"),
    progressFill: $("progress-fill"),
    progressModal: $("progress-modal"),
    progressSummaryText: $("progress-summary-text"),
    progressGrid: $("progress-grid"),
    btnCloseProgress: $("btn-close-progress"),
    btnDoneProgress: $("btn-done-progress"),
    btnResetProgress: $("btn-reset-progress"),
    exerciseSelect: $("exercise-select"),
    exerciseTitle: $("exercise-title"),
    exerciseStatus: $("exercise-status"),
    exerciseInstructions: $("exercise-instructions"),
    btnToggleHint: $("btn-toggle-hint"),
    hintDrawer: $("exercise-hint-drawer"),
    stepperBar: $("stepper-bar"),
    stepFirst: $("step-first"),
    stepPrev: $("step-prev"),
    stepNext: $("step-next"),
    stepLast: $("step-last"),
    stepCounter: $("step-counter"),
    stepExplanation: $("step-explanation"),
    stepExit: $("step-exit"),
    consoleOutput: $("console-output"),
    inputBar: $("input-bar"),
    inputPromptLabel: $("input-prompt-label"),
    inputField: $("input-field"),
    inputSubmit: $("input-submit"),
    variablesBody: $("variables-body"),
    toast: $("toast")
  };

  let editorManager = null;

  function safeGetStorage(key) {
    try { return window.localStorage.getItem(key); } catch (_) { return null; }
  }
  function safeSetStorage(key, value) {
    try { window.localStorage.setItem(key, value); } catch (_) { /* ignore */ }
  }
  function safeRemoveStorage(key) {
    try { window.localStorage.removeItem(key); } catch (_) { /* ignore */ }
  }

  function loadSolved() {
    const raw = safeGetStorage(PROGRESS_KEY);
    if (!raw) return;
    try {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) state.solved = new Set(list);
    } catch (_) {
      state.solved = new Set();
    }
  }

  function saveSolved() {
    safeSetStorage(PROGRESS_KEY, JSON.stringify([...state.solved]));
  }

  async function bootstrap() {
    try {
      bindUIEvents();
      loadSolved();
      await loadExercises();

      const keys = Object.keys(state.exercises);
      if (keys.length === 0) {
        if (el.exerciseSelect) {
          el.exerciseSelect.innerHTML = `<option value="">No exercises found</option>`;
        }
        appendConsole("Error: No exercises could be loaded from exercises.json or js/exercises_fallback.js.", "log-stderr");
        return;
      }

      const initialKey = state.exercises.debug01 ? "debug01" : keys[0];
      const initialExercise = state.exercises[initialKey];

      if (window.CodeEditorManager) {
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
      }

      selectExercise(initialKey, true);
      renderProgressUI();
      initWorker();
    } catch (err) {
      console.error("Bootstrap error:", err);
      appendConsole(`Startup error: ${err.message}`, "log-stderr");
    }
  }

  async function loadExercises() {
    if (window.location.protocol !== "file:") {
      try {
        const res = await fetch("exercises.json", { cache: "no-store" });
        if (res.ok) {
          state.exercises = await res.json();
        }
      } catch (err) {
        console.warn("fetch('exercises.json') unavailable, using local fallback:", err);
      }
    }

    if (!state.exercises || Object.keys(state.exercises).length === 0) {
      if (window.EXERCISES_FALLBACK && Object.keys(window.EXERCISES_FALLBACK).length > 0) {
        state.exercises = { ...window.EXERCISES_FALLBACK };
      } else {
        state.exercises = {};
      }
    }

    delete state.exercises.default;
    renderExerciseOptions();
  }

  function renderExerciseOptions() {
    if (!el.exerciseSelect) return;
    const current = el.exerciseSelect.value || state.currentExerciseKey;
    el.exerciseSelect.innerHTML = Object.entries(state.exercises)
      .map(([key, item]) => {
        const mark = state.solved.has(key) ? "✓ " : "";
        return `<option value="${escapeHtml(key)}">${mark}${escapeHtml(item.title)}</option>`;
      })
      .join("");
    if (current && state.exercises[current]) {
      el.exerciseSelect.value = current;
    }
  }

  function updateNextButtonState() {
    if (!el.btnNextProblem) return;
    const keys = Object.keys(state.exercises);
    const idx = keys.indexOf(state.currentExerciseKey);
    const hasNext = idx !== -1 && idx < keys.length - 1;
    const isSolved = state.solved.has(state.currentExerciseKey);

    el.btnNextProblem.style.display = hasNext && isSolved ? "inline-flex" : "none";
  }

  function goToNextProblem() {
    const keys = Object.keys(state.exercises);
    const idx = keys.indexOf(state.currentExerciseKey);
    if (idx !== -1 && idx < keys.length - 1) {
      selectExercise(keys[idx + 1], true);
    }
  }

  function renderProgressUI() {
    const keys = Object.keys(state.exercises);
    const total = keys.length;
    const solvedCount = keys.filter((k) => state.solved.has(k)).length;
    const pct = total ? Math.round((solvedCount / total) * 100) : 0;

    if (el.progressLabel) el.progressLabel.textContent = `${solvedCount} / ${total} Solved`;
    if (el.progressFill) el.progressFill.style.width = `${pct}%`;
    if (el.exerciseStatus) {
      el.exerciseStatus.style.display = state.solved.has(state.currentExerciseKey) ? "inline-flex" : "none";
    }
    updateNextButtonState();
    renderExerciseOptions();
  }

  function openProgressModal() {
    if (!el.progressModal || !el.progressGrid || !el.progressSummaryText) return;
    const keys = Object.keys(state.exercises);
    const solvedCount = keys.filter((k) => state.solved.has(k)).length;
    const pct = keys.length ? Math.round((solvedCount / keys.length) * 100) : 0;

    el.progressSummaryText.textContent = `Solved ${solvedCount} of ${keys.length} problems (${pct}%). Click any problem to jump to it.`;
    el.progressGrid.innerHTML = keys
      .map((key) => {
        const isDone = state.solved.has(key);
        const title = state.exercises[key].title || key;
        return `<button type="button" class="progress-chip ${isDone ? "solved" : ""}" data-key="${escapeHtml(key)}">${isDone ? "✓" : "○"} ${escapeHtml(title)}</button>`;
      })
      .join("");
    el.progressGrid.querySelectorAll(".progress-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        selectExercise(chip.dataset.key, true);
        el.progressModal.style.display = "none";
      });
    });
    el.progressModal.style.display = "flex";
  }

  function selectExercise(key, useSavedDraft = true) {
    const ex = state.exercises[key];
    if (!ex) return;

    exitStepMode();
    if (el.inputBar) el.inputBar.classList.remove("active");
    state.collectedInputs = [];
    state.currentExerciseKey = key;
    if (el.exerciseSelect) el.exerciseSelect.value = key;
    if (el.exerciseTitle) el.exerciseTitle.textContent = ex.title;
    if (el.exerciseInstructions) el.exerciseInstructions.textContent = ex.instructions || "";
    if (el.exerciseStatus) el.exerciseStatus.style.display = state.solved.has(key) ? "inline-flex" : "none";
    updateNextButtonState();

    if (el.hintDrawer && el.btnToggleHint) {
      el.hintDrawer.classList.remove("visible");
      el.btnToggleHint.textContent = "💡 Show Hint";
      if (ex.hint && ex.hint.trim().length > 0) {
        el.btnToggleHint.style.display = "inline-flex";
        el.hintDrawer.textContent = `💡 Hint: ${ex.hint}`;
      } else {
        el.btnToggleHint.style.display = "none";
        el.hintDrawer.textContent = "";
      }
    }

    const saved = useSavedDraft ? safeGetStorage(STORAGE_KEY_PREFIX + key) : null;
    if (editorManager) editorManager.setValue(saved !== null ? saved : ex.code);

    clearConsole();
    resetVariablesTable();
  }

  function resetCurrentExercise() {
    const key = state.currentExerciseKey || (el.exerciseSelect && el.exerciseSelect.value);
    if (!key || !state.exercises[key]) return;
    safeRemoveStorage(STORAGE_KEY_PREFIX + key);
    selectExercise(key, false);
    showToast("Exercise reset to original code");
  }

  function clearConsole() {
    if (el.consoleOutput) el.consoleOutput.innerHTML = "";
    if (el.inputBar) el.inputBar.classList.remove("active");
  }

  function resetVariablesTable() {
    if (el.variablesBody) {
      el.variablesBody.innerHTML = `<tr><td colspan="3" class="empty-vars">Run or Step through code to inspect variables...</td></tr>`;
    }
  }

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
    if (el.inputBar) el.inputBar.classList.remove("active");

    if (resetInputs) {
      state.collectedInputs = [];
      clearConsole();
    }

    state.pendingMode = mode;
    setRunningState(true);

    const workerMode = mode === "check" ? "run" : mode;
    state.worker.postMessage({
      type: workerMode,
      code: editorManager.getValue(),
      inputs: state.collectedInputs
    });
  }

  function normalizeOutput(str) {
    return String(str || "")
      .replace(/\r\n/g, "\n")
      .split("\n")
      .map((line) => line.trimEnd())
      .join("\n")
      .trim();
  }

  function evaluateCheckResult(payload) {
    const ex = state.exercises[state.currentExerciseKey] || {};
    const hasError = Boolean(payload.error && payload.error.traceback);
    const actual = normalizeOutput(payload.stdout);
    const expectedRaw = ex.expectedOutput ?? ex.expected_output ?? null;
    const expectedBehavior = ex.expectedBehavior ?? ex.expected_behavior ?? "";

    if (hasError) {
      appendConsoleBox(
        "❌ Not quite yet — your code raised an error.\nFix the error above and click Check again." +
          (expectedRaw !== null ? `\n\nExpected output:\n${expectedRaw}` : "") +
          (expectedBehavior ? `\n\nExpected behaviour:\n${expectedBehavior}` : ""),
        "log-check-fail"
      );
      return;
    }

    if (expectedRaw !== null) {
      const expected = normalizeOutput(expectedRaw);
      if (actual === expected) {
        markSolved();
        appendConsoleBox("✅ Correct! Great debugging — your output matches the expected result.", "log-check-pass");
      } else {
        appendConsoleBox(
          `❌ Output doesn't match yet.\n\nYour output:\n${actual || "(no output)"}\n\nExpected output:\n${expectedRaw}`,
          "log-check-fail"
        );
      }
      return;
    }

    markSolved();
    appendConsoleBox(
      "✅ Your code ran with no errors and has been marked as solved." +
        (expectedBehavior ? `\nExpected behaviour: ${expectedBehavior}` : ""),
      "log-check-pass"
    );
  }

  function markSolved() {
    if (!state.solved.has(state.currentExerciseKey)) {
      state.solved.add(state.currentExerciseKey);
      saveSolved();
      renderProgressUI();
      showToast("Problem marked as solved!");
    }
  }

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

    if (state.pendingMode === "check") {
      evaluateCheckResult(payload);
    }

    renderVariablesTable(payload.vars, []);
  }

  function handleTraceResult(payload) {
    if (payload.error && payload.error.need_input) {
      const lastStdout = payload.steps.length ? payload.steps[payload.steps.length - 1].stdout : "";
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
    if (editorManager) editorManager.setReadOnly(true);
    if (el.stepperBar) el.stepperBar.classList.add("active");
    renderCurrentStep();
  }

  function renderCurrentStep() {
    const step = state.traceSteps[state.currentStepIdx];
    const prevVars = state.currentStepIdx > 0 ? state.traceSteps[state.currentStepIdx - 1].vars : [];

    if (el.stepCounter) el.stepCounter.textContent = `Step ${state.currentStepIdx + 1} / ${state.traceSteps.length}`;
    if (el.stepExplanation) el.stepExplanation.innerHTML = step.explanation || "";

    if (el.stepFirst) el.stepFirst.disabled = state.currentStepIdx === 0;
    if (el.stepPrev) el.stepPrev.disabled = state.currentStepIdx === 0;
    if (el.stepNext) el.stepNext.disabled = state.currentStepIdx === state.traceSteps.length - 1;
    if (el.stepLast) el.stepLast.disabled = state.currentStepIdx === state.traceSteps.length - 1;

    clearConsole();
    if (step.stdout) renderStdout(step.stdout);
    if (step.error) {
      renderFriendlyError(step.error);
    } else if (step.line === null) {
      appendConsole("\n✓ Program finished.", "log-system");
    }

    if (editorManager) {
      if (step.line) {
        editorManager.highlightStep(step.line, step.error ? "error-step-line" : "active-step-line", step.focus);
      } else {
        editorManager.clearHighlights();
      }
    }

    renderVariablesTable(step.vars, prevVars);
  }

  function stepForward() {
    if (state.isStepMode && state.currentStepIdx < state.traceSteps.length - 1) {
      state.currentStepIdx++;
      renderCurrentStep();
    }
  }

  function stepBackward() {
    if (state.isStepMode && state.currentStepIdx > 0) {
      state.currentStepIdx--;
      renderCurrentStep();
    }
  }

  function exitStepMode() {
    if (!state.isStepMode && !(el.stepperBar && el.stepperBar.classList.contains("active"))) return;
    state.isStepMode = false;
    if (el.stepperBar) el.stepperBar.classList.remove("active");
    if (editorManager) {
      editorManager.setReadOnly(false);
      editorManager.clearHighlights();
    }
  }

  function promptForInput(promptText) {
    if (!el.inputBar || !el.inputField) return;
    if (el.inputPromptLabel) el.inputPromptLabel.textContent = promptText || "Input:";
    el.inputField.value = "";
    el.inputBar.classList.add("active");
    el.inputField.focus();
  }

  function submitUserInput() {
    if (!el.inputField) return;
    state.collectedInputs.push(el.inputField.value);
    if (el.inputBar) el.inputBar.classList.remove("active");
    startExecution(state.pendingMode, false);
  }

  function renderVariablesTable(vars, prevVars) {
    if (!el.variablesBody) return;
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
    const match = ERROR_HINTS.find(([errType]) => traceback.includes(errType));
    return match ? match[1] : null;
  }

  function renderFriendlyError(traceback) {
    const idx = traceback.indexOf('File "<student_code>"');
    const cleanTrace = idx !== -1 ? "Traceback (most recent call last):\n  " + traceback.slice(idx) : traceback;
    appendConsole(cleanTrace, "log-stderr");

    const autoHint = getBeginnerHint(cleanTrace);
    if (autoHint) appendConsoleBox("💡 " + autoHint, "log-hint");

    const errLine = extractErrorLine(cleanTrace);
    if (errLine && editorManager) editorManager.highlightStep(errLine, "error-step-line");
  }

  function on(node, event, handler) {
    if (node) node.addEventListener(event, handler);
  }

  function bindUIEvents() {
    on(el.btnRun, "click", () => startExecution("run"));
    on(el.btnCheck, "click", () => startExecution("check"));
    on(el.btnStep, "click", () => startExecution("trace"));
    on(el.btnNextProblem, "click", goToNextProblem);

    on(el.btnStop, "click", () => {
      state.isPythonReady = false;
      if (el.inputBar) el.inputBar.classList.remove("active");
      setRunningState(false);
      appendConsole("\n⏹ Execution stopped by user.", "log-stderr");
      initWorker();
    });

    on(el.exerciseSelect, "change", (e) => selectExercise(e.target.value, true));

    on(el.btnToggleHint, "click", () => {
      if (!el.hintDrawer || !el.btnToggleHint) return;
      const isVisible = el.hintDrawer.classList.toggle("visible");
      el.btnToggleHint.textContent = isVisible ? "💡 Hide Hint" : "💡 Show Hint";
    });

    on(el.btnProgress, "click", openProgressModal);
    on(el.btnCloseProgress, "click", () => { if (el.progressModal) el.progressModal.style.display = "none"; });
    on(el.btnDoneProgress, "click", () => { if (el.progressModal) el.progressModal.style.display = "none"; });
    on(el.progressModal, "click", (e) => {
      if (e.target === el.progressModal) el.progressModal.style.display = "none";
    });
    on(el.btnResetProgress, "click", () => {
      state.solved.clear();
      saveSolved();
      try {
        Object.keys(window.localStorage)
          .filter((k) => k.startsWith(STORAGE_KEY_PREFIX))
          .forEach((k) => safeRemoveStorage(k));
      } catch (_) { /* ignore */ }
      selectExercise(state.currentExerciseKey, false);
      renderProgressUI();
      openProgressModal();
      showToast("All progress and saved code reset");
    });

    on(el.stepFirst, "click", () => { state.currentStepIdx = 0; renderCurrentStep(); });
    on(el.stepPrev, "click", stepBackward);
    on(el.stepNext, "click", stepForward);
    on(el.stepLast, "click", () => { state.currentStepIdx = state.traceSteps.length - 1; renderCurrentStep(); });
    on(el.stepExit, "click", exitStepMode);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && el.progressModal && el.progressModal.style.display === "flex") {
        el.progressModal.style.display = "none";
        return;
      }
      if (!state.isStepMode || document.activeElement === el.inputField) return;
      if (e.key === "Escape") { e.preventDefault(); exitStepMode(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); stepForward(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); stepBackward(); }
    });

    on(el.inputSubmit, "click", submitUserInput);
    on(el.inputField, "keydown", (e) => { if (e.key === "Enter") submitUserInput(); });

    on(el.btnReset, "click", resetCurrentExercise);
    on(el.btnClearConsole, "click", () => {
      clearConsole();
      showToast("Console cleared");
    });
  }

  function setRunningState(running) {
    const disabled = running || !state.isPythonReady;
    if (el.btnRun) el.btnRun.disabled = disabled;
    if (el.btnCheck) el.btnCheck.disabled = disabled;
    if (el.btnStep) el.btnStep.disabled = disabled;
    if (el.btnStop) el.btnStop.style.display = running ? "inline-flex" : "none";
  }

  function renderStdout(text) {
    if (text) appendConsole(text, "log-stdout");
  }

  function appendConsole(text, className) {
    if (!el.consoleOutput) return;
    const span = document.createElement("span");
    span.className = className;
    span.textContent = text;
    el.consoleOutput.appendChild(span);
    el.consoleOutput.scrollTop = el.consoleOutput.scrollHeight;
  }

  function appendConsoleBox(text, className) {
    if (!el.consoleOutput) return;
    const div = document.createElement("div");
    div.className = className;
    div.textContent = text;
    el.consoleOutput.appendChild(div);
    el.consoleOutput.scrollTop = el.consoleOutput.scrollHeight;
  }

  function showToast(msg) {
    if (!el.toast) return;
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