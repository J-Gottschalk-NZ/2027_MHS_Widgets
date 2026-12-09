/* Loads Monaco from the CDN and creates the editor. */
const MONACO_BASE = "https://cdn.jsdelivr.net/npm/monaco-editor@0.52.0/min";

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error("Could not load " + src));
    document.head.appendChild(s);
  });
}

function findEnclosingPlainStringStart(model, position) {
  const offset = model.getOffsetAt(position);
  const text = model.getValue();
  let i = 0;

  while (i < offset) {
    const ch = text[i];

    // Skip comments to end of line
    if (ch === "#") {
      while (i < offset && text[i] !== "\n") i++;
      continue;
    }

    // Check for string prefixes (f, r, b, u, fr, rf, br, rb, etc.) + quote
    let prefixStart = i;
    let prefix = "";
    while (i < offset && /[fFrRbBuU]/.test(text[i]) && prefix.length < 2) {
      prefix += text[i];
      i++;
    }

    if (i < offset && (text[i] === '"' || text[i] === "'")) {
      const quoteChar = text[i];
      const isTriple = text.slice(i, i + 3) === quoteChar.repeat(3);
      const delim = isTriple ? quoteChar.repeat(3) : quoteChar;
      const quoteStart = i;
      i += delim.length;

      // Scan until closing delimiter or cursor offset
      let closed = false;
      while (i < offset) {
        if (text[i] === "\\") {
          i += 2;
          continue;
        }
        if (!isTriple && text[i] === "\n") {
          // Unterminated single-line string ended at newline
          closed = true;
          i++;
          break;
        }
        if (text.slice(i, i + delim.length) === delim) {
          closed = true;
          i += delim.length;
          break;
        }
        i++;
      }

      // Cursor is inside this string if it hasn't closed before the cursor
      if (!closed && offset >= quoteStart + delim.length) {
        // Only convert plain strings (no f/b/r/u prefix)
        if (prefix.length === 0) {
          return model.getPositionAt(prefixStart);
        }
        return null;
      }
      continue;
    }

    // Not a string; reset if we consumed letters that weren't followed by a quote
    if (prefix.length > 0) {
      i = prefixStart + 1;
    } else {
      i++;
    }
  }

  return null;
}

function attachAutoFString(editor) {
  let applying = false;

  editor.onDidChangeModelContent((e) => {
    if (applying || e.isUndoing || e.isRedoing) return;
    if (e.changes.length !== 1) return;

    const change = e.changes[0];
    // Trigger when typing '{' (Monaco auto-closing brackets may insert '{}' at once)
    if (change.text !== "{" && change.text !== "{}") return;

    const model = editor.getModel();
    if (!model) return;

    const insertPos = {
      lineNumber: change.range.startLineNumber,
      column: change.range.startColumn,
    };

    const stringStart = findEnclosingPlainStringStart(model, insertPos);
    if (!stringStart) return;

    applying = true;
    try {
      editor.executeEdits("auto-fstring", [
        {
          range: new window.monaco.Range(
            stringStart.lineNumber,
            stringStart.column,
            stringStart.lineNumber,
            stringStart.column
          ),
          text: "f",
          forceMoveMarkers: true,
        },
      ]);
    } finally {
      applying = false;
    }
  });
}

async function createEditor(container, { code, theme, fontSize }) {
  await loadScript(`${MONACO_BASE}/vs/loader.js`);

  // Monaco's workers live on another origin, so bootstrap them through a data: URL.
  window.MonacoEnvironment = {
    getWorkerUrl: () =>
      "data:text/javascript;charset=utf-8," +
      encodeURIComponent(
        `self.MonacoEnvironment={baseUrl:'${MONACO_BASE}/'};importScripts('${MONACO_BASE}/vs/base/worker/workerMain.js');`
      ),
  };

  window.require.config({ paths: { vs: `${MONACO_BASE}/vs` } });
  await new Promise((resolve) => window.require(["vs/editor/editor.main"], resolve));

  const editor = window.monaco.editor.create(container, {
    value: code,
    language: "python",
    theme: theme === "light" ? "vs" : "vs-dark",
    fontSize,
    automaticLayout: true,
    minimap: { enabled: false },
    glyphMargin: true,
    scrollBeyondLastLine: false,
    tabSize: 4,
    insertSpaces: true,
    wordWrap: "on",
  });

  attachAutoFString(editor);
  return editor;
}