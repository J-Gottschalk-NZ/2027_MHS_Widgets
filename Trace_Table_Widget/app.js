(() => {
  "use strict";

  const MAX_TRACE_STEPS = 300;

  /* ---------------------------------------------------------
   * Single Source of Truth for Exercises
   * --------------------------------------------------------- */
  const EXERCISES = [
    {
      id: "ex1",
      group: "Set 1 (Exercises 1–10)",
      title: "Exercise 1: The Basics (Variable Updates)",
      instructions: "Read the code line by line. Every time a variable changes, write its new value in the next row of the table. If a variable doesn’t change on that line, you can leave the box blank or rewrite the current number.",
      code: `apples = 5\nbananas = 2\napples = apples + 3\ntotal_fruit = apples + bananas\nbananas = bananas - 1`
    },
    {
      id: "ex2",
      group: "Set 1 (Exercises 1–10)",
      title: "Exercise 2: Basic if Statement",
      instructions: "Read the code line by line. Trace the values of the variables and evaluate whether the condition is true or false.",
      code: `num = 10\nif num > 5:\n    result = "Greater"`
    },
    {
      id: "ex3",
      group: "Set 1 (Exercises 1–10)",
      title: "Exercise 3: The while Loop",
      instructions: "Loops repeat code! Make sure you trace the variables every single time the loop runs. Note: Line 3 is the check condition, so you evaluate it multiple times.",
      code: `score = 0\npoints = 10\nwhile score < 30:\n    score = score + points`
    },
    {
      id: "ex4",
      group: "Set 1 (Exercises 1–10)",
      title: "Exercise 4: Conditional Logic (if-else)",
      instructions: "Read the code line by line. Pay close attention to which branch of the if-else statement executes based on the condition.",
      code: `age = 16\nticket_price = 20\nif age < 18:\n    discount = 5\nelse:\n    discount = 0\nfinal_price = ticket_price - discount`
    },
    {
      id: "ex5",
      group: "Set 1 (Exercises 1–10)",
      title: "Exercise 5: Variable Updates (Pets)",
      instructions: "Read the code line by line. Every time a variable changes, write its new value in the next row of the table. If a variable doesn’t change on that line, you can leave the box blank or rewrite the current number.",
      code: `cats = 3\ndogs = 4\ncats = cats + 2\ntotal_pets = cats + dogs\ndogs = dogs - 1`
    },
    {
      id: "ex6",
      group: "Set 1 (Exercises 1–10)",
      title: "Exercise 6: Basic for Loop",
      instructions: "Read the code line by line. Trace the values of the variables every time the loop iterates through the list.",
      code: `scores = [1, 3, 12]\nfor score in scores:\n    total = score * 2`
    },
    {
      id: "ex7",
      group: "Set 1 (Exercises 1–10)",
      title: "Exercise 7: The for Loop with range",
      instructions: "Loops repeat code! Make sure you trace the variables every single time the loop runs. Note: range(3) produces the numbers [0, 1, 2], storing each value temporarily in i.",
      code: `energy = 10\nfor i in range(3):\n    energy = energy + i`
    },
    {
      id: "ex8",
      group: "Set 1 (Exercises 1–10)",
      title: "Exercise 8: Conditional Logic (Weather)",
      instructions: "Read the code line by line. Pay close attention to which branch of the if-else statement executes based on the condition.",
      code: `temp = 22\nif temp >= 20:\n    weather = "Warm"\nelse:\n    weather = "Cold"`
    },
    {
      id: "ex9",
      group: "Set 1 (Exercises 1–10)",
      title: "Exercise 9: Accumulator Pattern",
      instructions: "Trace how the counter and accumulator variables update in each step of the loop.",
      code: `count = 1\nproduct = 1\nwhile count <= 4:\n    product = product * count\n    count = count + 1`
    },
    {
      id: "ex10",
      group: "Set 1 (Exercises 1–10)",
      title: "Exercise 10: Variable Swapping",
      instructions: "Trace how the temporary variable temp helps swap the values of two variables.",
      code: `x = 12\ny = 25\ntemp = x\nx = y\ny = temp`
    },
    {
      id: "ex11",
      group: "Set 2 (Exercises 11–15)",
      title: "Exercise 11: Updating a Single Variable",
      instructions: "Read the code line by line. Every time the score variable updates, record its new value.",
      code: `score = 10\nscore = score + 5\nscore = score + 2`
    },
    {
      id: "ex12",
      group: "Set 2 (Exercises 11–15)",
      title: "Exercise 12: Basic if Statement (Condition True)",
      instructions: "Read the code line by line. Trace the values of the variables and evaluate whether the condition is true or false.",
      code: `x = 8\nif x > 4:\n    y = 10`
    },
    {
      id: "ex13",
      group: "Set 2 (Exercises 11–15)",
      title: "Exercise 13: Simple if-else Statement",
      instructions: "Read the code line by line. Pay close attention to which branch of the if-else statement executes based on the condition.",
      code: `coins = 3\nif coins >= 5:\n    can_buy = "Yes"\nelse:\n    can_buy = "No"`
    },
    {
      id: "ex14",
      group: "Set 2 (Exercises 11–15)",
      title: "Exercise 14: Simple while Loop",
      instructions: "Loops repeat code! Make sure you trace the variables every single time the loop runs. Note: Line 2 is the check condition, so you evaluate it multiple times.",
      code: `count = 1\nwhile count <= 3:\n    count = count + 1`
    },
    {
      id: "ex15",
      group: "Set 2 (Exercises 11–15)",
      title: "Exercise 15: Loop Accumulator",
      instructions: "Trace how total updates in each step of the loop until the condition becomes false.",
      code: `total = 0\nstep = 2\nwhile total < 6:\n    total = total + step`
    }
  ];

  const EXERCISE_MAP = Object.fromEntries(EXERCISES.map((ex) => [ex.id, ex]));

  const dom = {
    codeInput: document.getElementById("codeInput"),
    presetSelect: document.getElementById("presetSelect"),
    exerciseTaskBanner: document.getElementById("exerciseTaskBanner"),
    tracePanelTitle: document.getElementById("tracePanelTitle"),
    lineGutter: document.getElementById("lineGutter"),
    highlightOverlay: document.getElementById("highlightOverlay"),
    tableContainer: document.getElementById("tableContainer"),
    diagnosticBanner: document.getElementById("diagnosticBanner"),
    scoreBadge: document.getElementById("scoreBadge"),
    progressBtn: document.getElementById("progressBtn"),
    progressModal: document.getElementById("progressModal"),
    progressList: document.getElementById("progressList"),
    closeProgressBtn: document.getElementById("closeProgressBtn"),
    toast: document.getElementById("toast")
  };

  let currentTrace = null;
  let activeLineNumber = null;
  let toastTimer = null;
  const sessionProgress = {}; // { [exerciseId]: { selfSolved, hinted, total } }

  /* ---------------------------------------------------------
   * Shared Quote-Aware String Scanner
   * Iterates characters while tracking active quote & escape state.
   * --------------------------------------------------------- */
  function scanWithQuotes(str, visitor) {
    let inQuote = null;
    let escaped = false;

    for (let i = 0; i < str.length; i++) {
      const ch = str[i];

      if (inQuote) {
        if (escaped) {
          escaped = false;
          if (visitor({ ch, index: i, state: "string-char", quote: inQuote }) === false) break;
        } else if (ch === "\\") {
          escaped = true;
          if (visitor({ ch, index: i, state: "string-escape", quote: inQuote }) === false) break;
        } else if (ch === inQuote) {
          const closedQuote = inQuote;
          inQuote = null;
          if (visitor({ ch, index: i, state: "string-close", quote: closedQuote }) === false) break;
        } else {
          if (visitor({ ch, index: i, state: "string-char", quote: inQuote }) === false) break;
        }
      } else if (ch === '"' || ch === "'") {
        inQuote = ch;
        if (visitor({ ch, index: i, state: "string-open", quote: inQuote }) === false) break;
      } else {
        if (visitor({ ch, index: i, state: "code", quote: null }) === false) break;
      }
    }

    return { unclosedQuote: inQuote };
  }

  /* ---------------------------------------------------------
   * UI & Clipboard Helpers
   * --------------------------------------------------------- */
  function showToast(msg) {
    dom.toast.textContent = msg;
    dom.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => dom.toast.classList.remove("show"), 2600);
  }

  function populateExerciseDropdown() {
    const groups = new Map();

    EXERCISES.forEach((ex) => {
      if (!groups.has(ex.group)) {
        const optgroup = document.createElement("optgroup");
        optgroup.label = ex.group;
        groups.set(ex.group, optgroup);
        dom.presetSelect.appendChild(optgroup);
      }
      const option = document.createElement("option");
      option.value = ex.id;
      option.textContent = ex.title;
      groups.get(ex.group).appendChild(option);
    });

    const customOpt = document.createElement("option");
    customOpt.value = "custom";
    customOpt.textContent = "-- Custom Code --";
    dom.presetSelect.appendChild(customOpt);
  }

  function formatShortTitle(ex) {
    // Converts "Exercise 1: The Basics (Variable Updates)" -> "Ex 1: The Basics"
    return ex.title
      .replace(/^Exercise\s+/i, "Ex ")
      .replace(/\s*\([^)]*\)\s*$/, "")
      .trim();
  }

  function updateExerciseBanner(key) {
    const ex = EXERCISE_MAP[key];
    if (ex) {
      dom.exerciseTaskBanner.innerHTML = `<strong>${ex.title}</strong> — ${ex.instructions}`;
      dom.tracePanelTitle.textContent = formatShortTitle(ex);
    } else {
      dom.exerciseTaskBanner.innerHTML = `<strong>Custom Code</strong> — Paste or write Python code on the left, click <strong>Generate Trace Table</strong>, and trace each line of execution.`;
      dom.tracePanelTitle.textContent = "Custom Code";
    }
  }

  function copyTextToClipboard(text, successMsg) {
    const fallbackCopy = () => {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:-9999px;left:-9999px;";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length);

      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      document.body.removeChild(ta);
      showToast(ok ? successMsg : "Clipboard blocked by browser—select and copy manually.");
    };

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(successMsg), fallbackCopy);
    } else {
      fallbackCopy();
    }
  }

  /* ---------------------------------------------------------
   * 1. Student Answer Normalization (Supports ' and " strings)
   * --------------------------------------------------------- */
  function normalizeAnswer(raw) {
    if (raw === null || raw === undefined) return "";
    const s = String(raw).trim();
    if (!s) return "";

    if (s.toLowerCase() === "undefined") return "undefined";
    if (s === "True") return "True";
    if (s === "False") return "False";
    if (s === "None") return "None";

    let out = "";
    scanWithQuotes(s, ({ ch, state }) => {
      if (state === "string-open" || state === "string-close") {
        // Canonicalize both single and double speech marks to single quotes
        out += "'";
      } else if (state === "string-char" || state === "string-escape") {
        // Preserve whitespace and characters inside string literals
        out += ch;
      } else if (!/[\s\u00A0]/.test(ch)) {
        // Strip all whitespace (including non-breaking spaces) outside strings
        out += ch;
      }
    });

    // Strip optional trailing comma before closing bracket/paren (e.g. "[1,3,12,]" -> "[1,3,12]")
    out = out.replace(/,([\]\)])/g, "$1");

    return out;
  }

  function formatPythonValue(val) {
    if (val === undefined) return "undefined";
    if (val === null) return "None";
    if (typeof val === "boolean") return val ? "True" : "False";
    if (typeof val === "string") return `'${val}'`;
    if (Array.isArray(val)) return `[${val.map(formatPythonValue).join(", ")}]`;
    return String(val);
  }

  /* ---------------------------------------------------------
   * 2. Safe Subset Python Parser & Step-by-Step Tracer
   * --------------------------------------------------------- */
  function preprocessCode(rawCode) {
    const rawLines = rawCode.replace(/\r\n/g, "\n").split("\n");
    const nonEmpty = rawLines.filter((l) => l.trim() !== "");
    const hasLineNums = nonEmpty.length > 0 && nonEmpty.every((l) => /^\s*\d+\s+/.test(l));

    const cleaned = rawLines.map((line) => {
      const withoutLineNum = hasLineNums ? line.replace(/^\s*\d+\s+/, "") : line;
      let res = "";
      scanWithQuotes(withoutLineNum, ({ ch, state }) => {
        if (state === "code" && ch === "#") return false;
        res += ch;
      });
      return res.replace(/\s+$/, "");
    });

    const firstCodeIdx = cleaned.findIndex((l) => l.trim() !== "");
    if (firstCodeIdx !== -1) {
      const baseIndent = cleaned[firstCodeIdx].match(/^(\s*)/)[1].length;
      if (baseIndent > 0) {
        for (let i = firstCodeIdx; i < cleaned.length; i++) {
          if (cleaned[i].trim() === "") continue;
          if (cleaned[i].match(/^(\s*)/)[1].length >= baseIndent) {
            cleaned[i] = cleaned[i].slice(baseIndent);
          }
        }
      }
    }

    return cleaned;
  }

  function validateSyntax(lines) {
    for (let i = 0; i < lines.length; i++) {
      const lineNo = i + 1;
      const trimmed = lines[i].trim();
      if (!trimmed) continue;

      if (/(\+|-|\*|\/|%|=|<|>|and|or|in)\s*$/.test(trimmed)) {
        return `Line ${lineNo}: Incomplete expression ("${trimmed}"). A value or variable is missing after the operator.`;
      }

      let parens = 0;
      let brackets = 0;
      const { unclosedQuote } = scanWithQuotes(trimmed, ({ ch, state }) => {
        if (state === "code") {
          if (ch === "(") parens++;
          else if (ch === ")") parens--;
          else if (ch === "[") brackets++;
          else if (ch === "]") brackets--;
        }
      });

      if (unclosedQuote) return `Line ${lineNo}: Unclosed string quote in "${trimmed}".`;
      if (parens !== 0) return `Line ${lineNo}: Unmatched parentheses in "${trimmed}".`;
      if (brackets !== 0) return `Line ${lineNo}: Unmatched square brackets in "${trimmed}".`;

      if (/^(if|elif|else|for|while)\b/.test(trimmed) && !trimmed.endsWith(":")) {
        return `Line ${lineNo}: Missing colon ":" at the end of "${trimmed}".`;
      }
    }
    return null;
  }

  const PY_BUILTINS = {
    True: "true",
    False: "false",
    None: "null",
    and: "&&",
    or: "||",
    not: "!",
    len: "__pyLen",
    range: "__pyRange",
    int: "__pyInt",
    float: "Number",
    str: "__pyStr"
  };

  const PY_HELPERS = {
    __pyLen: (x, lineNo) => {
      if (x == null || typeof x.length !== "number") {
        throw new Error(`Line ${lineNo}: len() requires a list or string.`);
      }
      return x.length;
    },
    __pyRange: (...args) => {
      let start = 0, stop = 0, step = 1;
      if (args.length === 1) [stop] = args;
      else if (args.length === 2) [start, stop] = args;
      else if (args.length === 3) [start, stop, step] = args;

      const arr = [];
      if (step > 0) for (let v = start; v < stop; v += step) arr.push(v);
      else if (step < 0) for (let v = start; v > stop; v += step) arr.push(v);
      return arr;
    },
    __pyInt: (v) => parseInt(v, 10),
    __pyStr: (v) => (v === null ? "None" : typeof v === "boolean" ? (v ? "True" : "False") : String(v))
  };

  function evalPyExpr(expr, env, lineNo) {
    const trimmed = expr.trim();
    if (!trimmed) throw new Error(`Line ${lineNo}: Missing expression.`);

    let jsExpr = "";
    let i = 0;

    while (i < trimmed.length) {
      const ch = trimmed[i];
      if (ch === '"' || ch === "'") {
        const q = ch;
        let str = q;
        i++;
        while (i < trimmed.length) {
          str += trimmed[i];
          if (trimmed[i] === q && trimmed[i - 1] !== "\\") {
            i++;
            break;
          }
          i++;
        }
        jsExpr += str;
      } else if (/[A-Za-z_]/.test(ch)) {
        let ident = "";
        while (i < trimmed.length && /[A-Za-z0-9_]/.test(trimmed[i])) {
          ident += trimmed[i++];
        }
        if (ident in PY_BUILTINS) {
          jsExpr += PY_BUILTINS[ident];
        } else {
          if (!(ident in env)) {
            throw new Error(`Line ${lineNo}: Variable "${ident}" is used before being defined.`);
          }
          jsExpr += `__env["${ident}"]`;
        }
      } else if (trimmed.slice(i, i + 2) === "//") {
        throw new Error(`Line ${lineNo}: Floor division (//) is not supported in this simple tracer.`);
      } else {
        jsExpr += ch;
        i++;
      }
    }

    try {
      const fn = new Function(
        "__env",
        "__pyLen",
        "__pyRange",
        "__pyInt",
        "__pyStr",
        `"use strict"; return (${jsExpr});`
      );
      const result = fn(
        env,
        (x) => PY_HELPERS.__pyLen(x, lineNo),
        PY_HELPERS.__pyRange,
        PY_HELPERS.__pyInt,
        PY_HELPERS.__pyStr
      );
      return Array.isArray(result) ? [...result] : result;
    } catch (err) {
      if (err.message.startsWith("Line ")) throw err;
      throw new Error(`Line ${lineNo}: Could not evaluate "${trimmed}".`);
    }
  }

  function buildAst(lines) {
    let idx = 0;
    const getIndent = (line) => line.match(/^(\s*)/)[1].length;

    const getNextIndent = (startIdx) => {
      for (let j = startIdx; j < lines.length; j++) {
        if (lines[j].trim() !== "") return getIndent(lines[j]);
      }
      return 0;
    };

    function parseBlock(expectedIndent) {
      const stmts = [];
      while (idx < lines.length) {
        const raw = lines[idx];
        if (raw.trim() === "") {
          idx++;
          continue;
        }
        const indent = getIndent(raw);
        if (indent < expectedIndent) break;
        if (indent > expectedIndent) throw new Error(`Line ${idx + 1}: Unexpected indentation.`);

        const lineNo = idx + 1;
        const text = raw.trim();
        idx++;

        if (text.startsWith("if ")) {
          const cond = text.slice(3, -1).trim();
          const branches = [{ cond, body: parseBlock(getNextIndent(idx)), lineNo }];

          while (idx < lines.length) {
            while (idx < lines.length && lines[idx].trim() === "") idx++;
            if (idx >= lines.length) break;

            const nextInd = getIndent(lines[idx]);
            const nextTxt = lines[idx].trim();

            if (nextInd === expectedIndent && nextTxt.startsWith("elif ")) {
              const eLine = idx + 1;
              const eCond = nextTxt.slice(5, -1).trim();
              idx++;
              branches.push({ cond: eCond, body: parseBlock(getNextIndent(idx)), lineNo: eLine });
            } else if (nextInd === expectedIndent && nextTxt === "else:") {
              const elseLine = idx + 1;
              idx++;
              branches.push({ cond: null, body: parseBlock(getNextIndent(idx)), lineNo: elseLine });
              break;
            } else {
              break;
            }
          }
          stmts.push({ type: "if", branches });
        } else if (text.startsWith("for ")) {
          const m = text.match(/^for\s+([A-Za-z_][A-Za-z0-9_]*)\s+in\s+(.+):$/);
          if (!m) throw new Error(`Line ${lineNo}: Invalid for-loop syntax.`);
          stmts.push({ type: "for", target: m[1], iterExpr: m[2], body: parseBlock(getNextIndent(idx)), lineNo });
        } else if (text.startsWith("while ")) {
          const cond = text.slice(6, -1).trim();
          stmts.push({ type: "while", cond, body: parseBlock(getNextIndent(idx)), lineNo });
        } else if (/^print\s*\(/.test(text)) {
          const inner = text.replace(/^print\s*\(/, "").replace(/\)$/, "");
          stmts.push({ type: "print", expr: inner, lineNo });
        } else {
          stmts.push({ type: "assign", text, lineNo });
        }
      }
      return stmts;
    }

    return parseBlock(0);
  }

  const AUGMENTED_OPS = {
    "+=": (a, b) => a + b,
    "-=": (a, b) => a - b,
    "*=": (a, b) => a * b,
    "/=": (a, b) => a / b,
    "%=": (a, b) => a % b
  };

  function runPythonTrace(rawCode) {
    const lines = preprocessCode(rawCode);
    const syntaxErr = validateSyntax(lines);
    if (syntaxErr) throw new Error(syntaxErr);

    const ast = buildAst(lines);
    const env = {};
    const condState = {};
    const varOrder = [];
    const condOrder = [];
    const steps = [];
    let hasOutput = false;
    let guard = 0;

    const trackVar = (name) => {
      if (!varOrder.includes(name)) varOrder.push(name);
    };

    const trackCond = (condExpr) => {
      const clean = condExpr.trim().replace(/\s+/g, " ");
      if (!condOrder.includes(clean)) condOrder.push(clean);
      return clean;
    };

    const stepGuard = () => {
      if (++guard > MAX_TRACE_STEPS) {
        throw new Error(`Execution stopped after ${MAX_TRACE_STEPS} steps (possible infinite loop).`);
      }
    };

    function snapshot(lineNo, changedVars, condEval = null, outputVal = null) {
      const state = {};
      for (const v of varOrder) {
        state[v] = v in env ? formatPythonValue(env[v]) : "undefined";
      }
      const changedConds = new Set();
      if (condEval) {
        condState[condEval.expr] = condEval.value;
        changedConds.add(condEval.expr);
      }
      const cState = {};
      for (const c of condOrder) {
        cState[c] = c in condState ? condState[c] : "undefined";
      }
      steps.push({
        lineNo,
        state,
        condState: cState,
        changedVars: new Set(changedVars),
        changedConds,
        condEval,
        output: outputVal
      });
    }

    function execStmts(stmts) {
      for (const stmt of stmts) {
        stepGuard();

        if (stmt.type === "assign") {
          const augMatch = stmt.text.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*(\+=|-=|\*=|\/=|%=)\s*(.+)$/);
          if (augMatch) {
            const [, varName, op, rhs] = augMatch;
            if (!(varName in env)) {
              throw new Error(`Line ${stmt.lineNo}: Variable "${varName}" used before assignment.`);
            }
            const val = evalPyExpr(rhs, env, stmt.lineNo);
            env[varName] = AUGMENTED_OPS[op](env[varName], val);
            trackVar(varName);
            snapshot(stmt.lineNo, [varName]);
            continue;
          }

          const eqIdx = stmt.text.indexOf("=");
          if (eqIdx === -1) {
            throw new Error(`Line ${stmt.lineNo}: Unsupported statement "${stmt.text}".`);
          }
          const lhs = stmt.text.slice(0, eqIdx).trim();
          const rhs = stmt.text.slice(eqIdx + 1).trim();

          if (lhs.includes(",")) {
            const targets = lhs.split(",").map((t) => t.trim());
            const vals = evalPyExpr(`[${rhs}]`, env, stmt.lineNo);
            if (!Array.isArray(vals) || vals.length !== targets.length) {
              throw new Error(`Line ${stmt.lineNo}: Unpacking mismatch.`);
            }
            targets.forEach((t, i) => {
              env[t] = vals[i];
              trackVar(t);
            });
            snapshot(stmt.lineNo, targets);
          } else {
            if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(lhs)) {
              throw new Error(`Line ${stmt.lineNo}: Invalid variable name "${lhs}".`);
            }
            env[lhs] = evalPyExpr(rhs, env, stmt.lineNo);
            trackVar(lhs);
            snapshot(stmt.lineNo, [lhs]);
          }
        } else if (stmt.type === "print") {
          hasOutput = true;
          const val = stmt.expr.trim() === "" ? "" : evalPyExpr(stmt.expr, env, stmt.lineNo);
          const formatted = typeof val === "string" ? val : formatPythonValue(val);
          snapshot(stmt.lineNo, [], null, formatted);
        } else if (stmt.type === "if") {
          for (const br of stmt.branches) {
            if (br.cond === null) {
              execStmts(br.body);
              break;
            }
            const condKey = trackCond(br.cond);
            const isTrue = Boolean(evalPyExpr(br.cond, env, br.lineNo));
            snapshot(br.lineNo, [], { expr: condKey, value: isTrue ? "True" : "False" });
            if (isTrue) {
              execStmts(br.body);
              break;
            }
          }
        } else if (stmt.type === "for") {
          const iterable = evalPyExpr(stmt.iterExpr, env, stmt.lineNo);
          if (!Array.isArray(iterable) && typeof iterable !== "string") {
            throw new Error(`Line ${stmt.lineNo}: "${stmt.iterExpr}" is not iterable.`);
          }
          trackVar(stmt.target);
          for (const item of iterable) {
            stepGuard();
            env[stmt.target] = item;
            snapshot(stmt.lineNo, [stmt.target]);
            execStmts(stmt.body);
          }
        } else if (stmt.type === "while") {
          const condKey = trackCond(stmt.cond);
          while (true) {
            stepGuard();
            const isTrue = Boolean(evalPyExpr(stmt.cond, env, stmt.lineNo));
            snapshot(stmt.lineNo, [], { expr: condKey, value: isTrue ? "True" : "False" });
            if (!isTrue) break;
            execStmts(stmt.body);
          }
        }
      }
    }

    execStmts(ast);

    for (const step of steps) {
      for (const v of varOrder) {
        if (!(v in step.state)) step.state[v] = "undefined";
      }
      for (const c of condOrder) {
        if (!(c in step.condState)) step.condState[c] = "undefined";
      }
    }

    return { lines, varOrder, condOrder, steps, hasOutput };
  }

  /* ---------------------------------------------------------
   * 3. Editor Chrome & Unified Trace Table Renderer
   * --------------------------------------------------------- */
  function renderEditorChrome() {
    const lines = dom.codeInput.value.replace(/\r\n/g, "\n").split("\n");
    const gutterFrag = document.createDocumentFragment();
    const overlayFrag = document.createDocumentFragment();

    lines.forEach((_, idx) => {
      const lineNo = idx + 1;
      const isActive = activeLineNumber === lineNo;

      const numDiv = document.createElement("div");
      numDiv.className = isActive ? "line-num active-line" : "line-num";
      numDiv.textContent = lineNo;
      gutterFrag.appendChild(numDiv);

      const hlDiv = document.createElement("div");
      hlDiv.className = isActive ? "highlight-row active-line" : "highlight-row";
      overlayFrag.appendChild(hlDiv);
    });

    dom.lineGutter.replaceChildren(gutterFrag);
    dom.highlightOverlay.replaceChildren(overlayFrag);
  }

  function setActiveLine(lineNo, rowIndex) {
    activeLineNumber = lineNo;
    renderEditorChrome();
    dom.tableContainer.querySelectorAll("tbody tr").forEach((tr, idx) => {
      tr.classList.toggle("active-row", idx === rowIndex);
    });
  }

  function getTraceColumns(trace) {
    const cols = [
      ...trace.varOrder.map((v) => ({ type: "var", key: v, label: v })),
      ...trace.condOrder.map((c) => ({
        type: "cond",
        key: c,
        label: c,
        thClass: "col-cond",
        title: "Decision condition (True / False)"
      }))
    ];
    if (trace.hasOutput) {
      cols.push({ type: "output", key: "__output__", label: "Output" });
    }
    return cols;
  }

  function createTraceCellInput(rowIdx, col, stepLineNo) {
    const input = document.createElement("input");
    input.type = "text";
    input.className = "trace-input is-undefined";
    input.value = "undefined";
    input.dataset.row = String(rowIdx);
    input.dataset.colType = col.type;
    input.dataset.colKey = col.key;
    input.dataset.hinted = "false";
    input.setAttribute("aria-label", `Row ${rowIdx + 1}, Line ${stepLineNo}, ${col.label}`);

    input.addEventListener("focus", () => {
      setActiveLine(stepLineNo, rowIdx);
      if (input.value.trim().toLowerCase() === "undefined") {
        input.select();
      }
    });

    input.addEventListener("input", () => {
      if (input.dataset.hinted !== "true") {
        input.classList.remove("cell-correct", "cell-incorrect");
      }
      input.classList.toggle("is-undefined", input.value.trim().toLowerCase() === "undefined");
    });

    return input;
  }

  function buildTraceTable() {
    dom.diagnosticBanner.classList.remove("visible");
    dom.diagnosticBanner.textContent = "";
    activeLineNumber = null;
    renderEditorChrome();

    const raw = dom.codeInput.value;
    if (!raw.trim()) {
      currentTrace = null;
      dom.scoreBadge.textContent = "No code";
      dom.scoreBadge.classList.remove("perfect", "assisted");
      dom.tableContainer.innerHTML = `<div class="empty-state">Paste or type Python code on the left, then click <strong>Generate Trace Table</strong>.</div>`;
      return;
    }

    try {
      currentTrace = runPythonTrace(raw);
    } catch (err) {
      currentTrace = null;
      dom.scoreBadge.textContent = "Syntax Hint";
      dom.scoreBadge.classList.remove("perfect", "assisted");
      dom.diagnosticBanner.textContent = err.message;
      dom.diagnosticBanner.classList.add("visible");
      dom.tableContainer.innerHTML = `<div class="empty-state">Fix the syntax issue highlighted above to generate the trace table.</div>`;
      return;
    }

    const columns = getTraceColumns(currentTrace);
    if (currentTrace.steps.length === 0 || columns.length === 0) {
      dom.scoreBadge.textContent = "0 steps";
      dom.tableContainer.innerHTML = `<div class="empty-state">No variable updates, decision checks, or print statements were executed.</div>`;
      return;
    }

    const table = document.createElement("table");
    table.className = "trace-table";

    // Build Header
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");

    const thLine = document.createElement("th");
    thLine.className = "col-line";
    thLine.textContent = "Line #";
    headRow.appendChild(thLine);

    columns.forEach((col) => {
      const th = document.createElement("th");
      if (col.thClass) th.className = col.thClass;
      if (col.title) th.title = col.title;
      th.textContent = col.label;
      headRow.appendChild(th);
    });

    thead.appendChild(headRow);
    table.appendChild(thead);

    // Build Body
    const tbody = document.createElement("tbody");

    currentTrace.steps.forEach((step, rowIdx) => {
      const tr = document.createElement("tr");

      const tdLine = document.createElement("td");
      tdLine.className = "line-cell";
      tdLine.textContent = step.lineNo;
      tdLine.title = `Highlight line ${step.lineNo}`;
      tdLine.addEventListener("click", () => setActiveLine(step.lineNo, rowIdx));
      tr.appendChild(tdLine);

      columns.forEach((col) => {
        const td = document.createElement("td");
        td.appendChild(createTraceCellInput(rowIdx, col, step.lineNo));
        tr.appendChild(td);
      });

      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    dom.tableContainer.replaceChildren(table);

    const totalInputs = currentTrace.steps.length * columns.length;
    dom.scoreBadge.textContent = `0 / ${totalInputs} checked`;
    dom.scoreBadge.classList.remove("perfect", "assisted");
  }

  /* ---------------------------------------------------------
   * 4. Cell Evaluation, Grading & Session Progress
   * --------------------------------------------------------- */
  function evaluateSingleCell(input) {
    const rowIdx = Number(input.dataset.row);
    const colType = input.dataset.colType;
    const colKey = input.dataset.colKey;
    const step = currentTrace.steps[rowIdx];
    const studentNorm = normalizeAnswer(input.value);

    if (colType === "output") {
      if (step.output === null) {
        return studentNorm === "undefined" || studentNorm === "";
      }
      const expectedNorm = normalizeAnswer(step.output);
      const unquotedExpected = expectedNorm.replace(/^'(.*)'$/, "$1");
      const unquotedStudent = studentNorm.replace(/^'(.*)'$/, "$1");
      return studentNorm === expectedNorm || unquotedStudent === unquotedExpected;
    }

    if (colType === "cond") {
      const actualCond = step.condState[colKey];
      if (actualCond === "undefined") {
        return studentNorm === "undefined";
      }
      if (step.changedConds.has(colKey)) {
        return studentNorm === actualCond;
      }
      return studentNorm === actualCond || studentNorm === "";
    }

    // Variable column
    const actualNorm = normalizeAnswer(step.state[colKey]);
    if (actualNorm === "undefined") {
      return studentNorm === "undefined";
    }
    if (step.changedVars.has(colKey)) {
      return studentNorm === actualNorm;
    }
    // Existing unchanged variable: accept current value or blank, reject "undefined"
    return studentNorm === actualNorm || studentNorm === "";
  }

  function checkAllAnswers() {
    if (!currentTrace) return;
    const inputs = Array.from(dom.tableContainer.querySelectorAll("input.trace-input"));
    if (inputs.length === 0) return;

    let studentCorrectCount = 0;
    let hintedCount = 0;

    inputs.forEach((input) => {
      const isCorrect = evaluateSingleCell(input);
      const wasHinted = input.dataset.hinted === "true";

      input.classList.remove("cell-correct", "cell-incorrect", "cell-hinted");

      if (wasHinted && isCorrect) {
        input.classList.add("cell-hinted");
        hintedCount++;
      } else if (isCorrect) {
        input.classList.add("cell-correct");
        studentCorrectCount++;
      } else {
        input.classList.add("cell-incorrect");
      }
    });

    const total = inputs.length;
    const activeExId = dom.presetSelect.value;
    if (EXERCISE_MAP[activeExId]) {
      sessionProgress[activeExId] = {
        selfSolved: studentCorrectCount,
        hinted: hintedCount,
        total
      };
    }

    dom.scoreBadge.classList.remove("perfect", "assisted");

    if (hintedCount > 0) {
      dom.scoreBadge.textContent = `${studentCorrectCount} / ${total} self-solved (${hintedCount} hinted)`;
      if (studentCorrectCount + hintedCount === total) {
        dom.scoreBadge.classList.add("assisted");
      }
    } else {
      dom.scoreBadge.textContent = `${studentCorrectCount} / ${total} cells correct`;
      if (studentCorrectCount === total) {
        dom.scoreBadge.classList.add("perfect");
        showToast("Great job! Every cell in the trace table is correct.");
      }
    }
  }

  function formatProgressText(entry) {
    const base = `${entry.selfSolved}/${entry.total} self-solved`;
    return entry.hinted > 0 ? `${base} (${entry.hinted} hinted)` : base;
  }

  function renderProgressModal() {
    const frag = document.createDocumentFragment();

    EXERCISES.forEach((ex) => {
      const entry = sessionProgress[ex.id];
      const row = document.createElement("div");
      row.className = entry ? "progress-row" : "progress-row is-unattempted";

      const title = document.createElement("span");
      title.className = "progress-row-title";
      title.textContent = formatShortTitle(ex);

      const score = document.createElement("span");
      score.className = "progress-row-score";

      if (entry) {
        score.textContent = formatProgressText(entry);
        score.classList.add("score-pill");
        if (entry.selfSolved === entry.total) {
          score.classList.add("perfect");
        } else if (entry.selfSolved + entry.hinted === entry.total) {
          score.classList.add("assisted");
        }
      } else {
        score.textContent = "Not attempted";
      }

      row.append(title, score);
      frag.appendChild(row);
    });

    dom.progressList.replaceChildren(frag);
    dom.progressModal.showModal();
  }

  function revealNextRow() {
    if (!currentTrace) return;
    const rows = Array.from(dom.tableContainer.querySelectorAll("tbody tr"));

    for (let r = 0; r < rows.length; r++) {
      const rowInputs = Array.from(rows[r].querySelectorAll("input.trace-input"));
      if (!rowInputs.some((inp) => !evaluateSingleCell(inp))) continue;

      const step = currentTrace.steps[r];
      rowInputs.forEach((inp) => {
        if (evaluateSingleCell(inp) && inp.dataset.hinted !== "true") {
          inp.classList.remove("cell-incorrect", "cell-hinted");
          inp.classList.add("cell-correct");
          return;
        }

        const { colType, colKey } = inp.dataset;
        let val = "";
        if (colType === "output") {
          val = step.output ?? "";
        } else if (colType === "cond") {
          val = step.condState[colKey];
        } else {
          val = step.state[colKey];
        }

        inp.value = val;
        inp.dataset.hinted = "true";
        inp.classList.remove("cell-incorrect", "cell-correct");
        inp.classList.add("cell-hinted");
        inp.classList.toggle("is-undefined", val === "undefined");
      });

      setActiveLine(step.lineNo, r);
      checkAllAnswers();
      return;
    }

    showToast("All rows are already complete!");
  }

  /* ---------------------------------------------------------
   * 5. Classroom Export & Standalone Embed Generator
   * --------------------------------------------------------- */
  function copyTableForClassroom() {
    if (!currentTrace) return;
    const headers = ["Line #", ...getTraceColumns(currentTrace).map((c) => c.label)];

    const rows = Array.from(dom.tableContainer.querySelectorAll("tbody tr")).map((tr, rIdx) => {
      const lineNo = currentTrace.steps[rIdx].lineNo;
      const vals = Array.from(tr.querySelectorAll("input.trace-input")).map((inp) => {
        const v = inp.value.trim();
        return inp.dataset.hinted === "true" ? `${v} [hint]` : v;
      });
      return [lineNo, ...vals].join("\t");
    });

    copyTextToClipboard([headers.join("\t"), ...rows].join("\n"), "Trace table copied! Ready to paste into Docs or Sheets.");
  }

  async function copyStandaloneHtml() {
    try {
      const [cssRes, jsRes] = await Promise.all([fetch("styles.css"), fetch("app.js")]);
      const [cssText, jsText] = await Promise.all([cssRes.text(), jsRes.text()]);

      const clone = document.documentElement.cloneNode(true);
      clone.querySelector('link[rel="stylesheet"]')?.remove();
      clone.querySelector('script[src="app.js"]')?.remove();

      const styleTag = document.createElement("style");
      styleTag.textContent = cssText;
      clone.querySelector("head").appendChild(styleTag);

      const scriptTag = document.createElement("script");
      scriptTag.textContent = jsText;
      clone.querySelector("body").appendChild(scriptTag);

      copyTextToClipboard(`<!DOCTYPE html>\n${clone.outerHTML}`, "Full standalone HTML copied! Paste into Google Sites Embed.");
    } catch {
      showToast("Could not bundle external files—ensure files are served over HTTP(S).");
    }
  }

  /* ---------------------------------------------------------
   * 6. Initialization & Event Listeners
   * --------------------------------------------------------- */
  function loadExercise(id) {
    dom.presetSelect.value = id;
    updateExerciseBanner(id);
    if (EXERCISE_MAP[id]) {
      dom.codeInput.value = EXERCISE_MAP[id].code;
      buildTraceTable();
    }
  }

  function syncDropdownWithEditor() {
    const selectedEx = EXERCISE_MAP[dom.presetSelect.value];
    if (selectedEx && dom.codeInput.value.trim() !== selectedEx.code.trim()) {
      dom.presetSelect.value = "custom";
      updateExerciseBanner("custom");
    }
  }

  document.getElementById("runCodeBtn").addEventListener("click", buildTraceTable);

  document.getElementById("clearCodeBtn").addEventListener("click", () => {
    dom.codeInput.value = "";
    loadExercise("custom");
    buildTraceTable();
    dom.codeInput.focus();
  });

  document.getElementById("checkBtn").addEventListener("click", checkAllAnswers);
  document.getElementById("hintBtn").addEventListener("click", revealNextRow);
  document.getElementById("resetTableBtn").addEventListener("click", buildTraceTable);
  document.getElementById("copyTableBtn").addEventListener("click", copyTableForClassroom);
  document.getElementById("copyEmbedBtn").addEventListener("click", copyStandaloneHtml);

  dom.progressBtn.addEventListener("click", renderProgressModal);
  dom.closeProgressBtn.addEventListener("click", () => dom.progressModal.close());
  dom.progressModal.addEventListener("click", (e) => {
    if (e.target === dom.progressModal) dom.progressModal.close();
  });

  dom.presetSelect.addEventListener("change", (e) => loadExercise(e.target.value));

  dom.codeInput.addEventListener("input", () => {
    renderEditorChrome();
    syncDropdownWithEditor();
  });

  dom.codeInput.addEventListener("paste", () => {
    setTimeout(() => {
      syncDropdownWithEditor();
      buildTraceTable();
    }, 20);
  });

  dom.codeInput.addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const { selectionStart, selectionEnd, value } = dom.codeInput;
      dom.codeInput.value = `${value.slice(0, selectionStart)}    ${value.slice(selectionEnd)}`;
      dom.codeInput.selectionStart = dom.codeInput.selectionEnd = selectionStart + 4;
      renderEditorChrome();
    }
  });

  // Boot
  populateExerciseDropdown();
  loadExercise("ex1");
})();