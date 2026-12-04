/**
 * js/editor.js
 * Configures Monaco Editor with PyCharm Darcula colors, Python symbol suggestions
 * (including inside f-string `{...}` placeholders), auto f-string prefixing on `{`,
 * and Thonny line/expression decorations.
 */

(function () {
  const PY_BUILTINS = [
    { label: "print", insertText: "print(${1:})", detail: "print(*objects, sep=' ', end='\\n')" },
    { label: "input", insertText: "input(${1:\"\"})", detail: "input(prompt='') -> str" },
    { label: "len", insertText: "len(${1:obj})", detail: "len(obj) -> int" },
    { label: "range", insertText: "range(${1:stop})", detail: "range(start, stop[, step])" },
    { label: "int", insertText: "int(${1:x})", detail: "int(x) -> integer" },
    { label: "float", insertText: "float(${1:x})", detail: "float(x) -> floating point" },
    { label: "str", insertText: "str(${1:x})", detail: "str(x) -> string" },
    { label: "bool", insertText: "bool(${1:x})", detail: "bool(x) -> boolean" },
    { label: "list", insertText: "list(${1:})", detail: "list(iterable) -> list" },
    { label: "sum", insertText: "sum(${1:iterable})", detail: "sum(iterable) -> number" },
    { label: "min", insertText: "min(${1:iterable})", detail: "min(iterable) -> item" },
    { label: "max", insertText: "max(${1:iterable})", detail: "max(iterable) -> item" },
    { label: "round", insertText: "round(${1:number}, ${2:2})", detail: "round(number, ndigits)" },
    { label: "abs", insertText: "abs(${1:x})", detail: "abs(x) -> absolute value" }
  ];

  const PY_KEYWORDS = [
    "False", "None", "True", "and", "as", "break", "class", "continue",
    "def", "elif", "else", "for", "from", "if", "import", "in", "is",
    "not", "or", "pass", "return", "while"
  ];

  class CodeEditorManager {
    constructor(containerId, { onRunShortcut, onExitStepMode, onContentChange }) {
      this.containerId = containerId;
      this.onRunShortcut = onRunShortcut;
      this.onExitStepMode = onExitStepMode;
      this.onContentChange = onContentChange;
      this.editor = null;
      this.decorations = [];
      this.isAutoPrefixing = false;
    }

    init(initialCode = "") {
      return new Promise((resolve) => {
        window.require.config({
          paths: { vs: "https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min/vs" }
        });

        window.require(["vs/editor/editor.main"], () => {
          this._defineDarculaTheme();
          this._registerAutocomplete();

          this.editor = monaco.editor.create(document.getElementById(this.containerId), {
            value: initialCode,
            language: "python",
            theme: "pycharm-darcula",
            fontSize: 15,
            fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace",
            automaticLayout: true,
            minimap: { enabled: false },
            tabSize: 4,
            insertSpaces: true,
            detectIndentation: false,
            renderWhitespace: "boundary",
            guides: { indentation: true },
            scrollBeyondLastLine: false,
            padding: { top: 12 },
            quickSuggestions: { other: true, comments: false, strings: true },
            suggestOnTriggerCharacters: true,
            wordBasedSuggestions: "off"
          });

          this._bindEvents();
          resolve(this);
        });
      });
    }

    _defineDarculaTheme() {
      monaco.editor.defineTheme("pycharm-darcula", {
        base: "vs-dark",
        inherit: true,
        rules: [
          { token: "keyword", foreground: "CC7832", fontStyle: "bold" },
          { token: "string", foreground: "6A8759" },
          { token: "string.escape", foreground: "CC7832" },
          { token: "number", foreground: "6897BB" },
          { token: "comment", foreground: "808080", fontStyle: "italic" },
          { token: "identifier", foreground: "A9B7C6" },
          { token: "type.identifier", foreground: "56A8F5" },
          { token: "delimiter", foreground: "A9B7C6" }
        ],
        colors: {
          "editor.background": "#2b2b2b",
          "editor.foreground": "#A9B7C6",
          "editor.lineHighlightBackground": "#323232",
          "editor.selectionBackground": "#214283",
          "editorCursor.foreground": "#BBBBBB",
          "editorLineNumber.foreground": "#606366",
          "editorLineNumber.activeForeground": "#A4A3A3",
          "editorGutter.background": "#313335",
          "editorIndentGuide.background": "#3b3f42",
          "editorSuggestWidget.background": "#2b2d30",
          "editorSuggestWidget.border": "#45494a",
          "editorSuggestWidget.selectedBackground": "#2f65ca"
        }
      });
    }

    /**
     * Checks whether the cursor is inside a normal string (not inside an f-string `{...}` expression),
     * so we avoid popping up variable names when typing plain prose inside quotes.
     */
    _isInsidePlainStringText(lineText, colIndex) {
      let inQuote = null;
      let isFString = false;
      let braceDepth = 0;

      for (let i = 0; i < colIndex; i++) {
        const ch = lineText[i];

        if (!inQuote) {
          if (ch === "#") return false;
          if (ch === '"' || ch === "'") {
            inQuote = ch;
            braceDepth = 0;
            // Check if preceded by f/F prefix
            let p = i - 1;
            let prefix = "";
            while (p >= 0 && /[fFrRbBuU]/.test(lineText[p])) {
              prefix += lineText[p].toLowerCase();
              p--;
            }
            const validPrefix = p < 0 || !/[A-Za-z0-9_]/.test(lineText[p]);
            isFString = validPrefix && prefix.includes("f");
          }
        } else {
          if (ch === "\\" && i + 1 < colIndex) {
            i++;
            continue;
          }
          if (isFString && ch === "{") {
            if (lineText[i + 1] === "{") {
              i++; // Escaped '{{'
            } else {
              braceDepth++;
            }
          } else if (isFString && ch === "}" && braceDepth > 0) {
            braceDepth--;
          } else if (ch === inQuote && braceDepth === 0) {
            inQuote = null;
            isFString = false;
          }
        }
      }

      // Suppress autocomplete only when inside quotes AND not inside an f-string `{...}` slot
      return inQuote !== null && (!isFString || braceDepth === 0);
    }

    _registerAutocomplete() {
      monaco.languages.registerCompletionItemProvider("python", {
        triggerCharacters: ["{"],
        provideCompletionItems: (model, position) => {
          const lineText = model.getLineContent(position.lineNumber);
          const colIndex = position.column - 1;

          // Do not suggest variables inside plain string text outside `{...}`
          if (this._isInsidePlainStringText(lineText, colIndex)) {
            return { suggestions: [] };
          }

          const wordInfo = model.getWordUntilPosition(position);
          const range = {
            startLineNumber: position.lineNumber,
            endLineNumber: position.lineNumber,
            startColumn: wordInfo.startColumn,
            endColumn: wordInfo.endColumn
          };

          const fullCode = model.getValue();
          const suggestions = [];
          const seen = new Set();

          // 1. User-defined functions
          const fnRegex = /^\s*def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)/gm;
          let match;
          while ((match = fnRegex.exec(fullCode)) !== null) {
            const fnName = match[1];
            const params = match[2].trim();
            if (!seen.has(fnName)) {
              seen.add(fnName);
              suggestions.push({
                label: fnName,
                kind: monaco.languages.CompletionItemKind.Function,
                insertText: params ? `${fnName}(\${1:${params}})` : `${fnName}()`,
                insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                detail: `def ${fnName}(${params})`,
                sortText: "0_" + fnName,
                range
              });
            }
          }

          // 2. Variables from assignments (`x = ...`) and loops (`for x in ...`)
          const varRegex = /(?:^|[;\n])\s*(?:for\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*(?:=|in\b)/g;
          while ((match = varRegex.exec(fullCode)) !== null) {
            const varName = match[1];
            if (!seen.has(varName) && !PY_KEYWORDS.includes(varName)) {
              seen.add(varName);
              suggestions.push({
                label: varName,
                kind: monaco.languages.CompletionItemKind.Variable,
                insertText: varName,
                detail: "Variable",
                sortText: "0_" + varName,
                range
              });
            }
          }

          // 3. Python Built-ins
          for (const fn of PY_BUILTINS) {
            if (!seen.has(fn.label)) {
              seen.add(fn.label);
              suggestions.push({
                label: fn.label,
                kind: monaco.languages.CompletionItemKind.Function,
                insertText: fn.insertText,
                insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                detail: fn.detail,
                sortText: "1_" + fn.label,
                range
              });
            }
          }

          // 4. Python Keywords
          for (const kw of PY_KEYWORDS) {
            if (!seen.has(kw)) {
              seen.add(kw);
              suggestions.push({
                label: kw,
                kind: monaco.languages.CompletionItemKind.Keyword,
                insertText: kw,
                detail: "Keyword",
                sortText: "2_" + kw,
                range
              });
            }
          }

          return { suggestions };
        }
      });
    }

    _bindEvents() {
      this.editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
        if (this.onRunShortcut) this.onRunShortcut();
      });

      this.editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Slash, () => {
        this.editor.getAction("editor.action.commentLine").run();
      });

      this.editor.onKeyDown((e) => {
        if (e.keyCode === monaco.KeyCode.Escape && this.onExitStepMode) {
          this.onExitStepMode();
        }
      });

      this.editor.onDidChangeModelContent((event) => {
        if (!this.isAutoPrefixing) {
          this._handleAutoFString(event);
        }
        this.clearHighlights();
        if (this.onContentChange) {
          this.onContentChange(this.getValue());
        }
      });
    }

    _handleAutoFString(event) {
      if (event.changes.length !== 1) return;
      const change = event.changes[0];
      if (change.text !== "{" && change.text !== "{}") return;

      const model = this.editor.getModel();
      const lineNum = change.range.startLineNumber;
      const lineText = model.getLineContent(lineNum);
      const typedColIndex = change.range.startColumn - 1;

      let inQuote = null;
      let quoteStartIndex = -1;

      for (let i = 0; i < typedColIndex; i++) {
        const ch = lineText[i];
        if (inQuote) {
          if (ch === "\\" && i + 1 < typedColIndex) {
            i++;
            continue;
          }
          if (ch === inQuote) {
            inQuote = null;
            quoteStartIndex = -1;
          }
        } else {
          if (ch === "#") break;
          if (ch === '"' || ch === "'") {
            inQuote = ch;
            quoteStartIndex = i;
          }
        }
      }

      if (!inQuote || quoteStartIndex === -1) return;

      let prefixStart = quoteStartIndex;
      while (prefixStart > 0 && /[fFrRbBuU]/.test(lineText[prefixStart - 1])) {
        prefixStart--;
      }
      if (prefixStart > 0 && /[A-Za-z0-9_]/.test(lineText[prefixStart - 1])) {
        return;
      }

      const existingPrefix = lineText.slice(prefixStart, quoteStartIndex).toLowerCase();
      if (existingPrefix.includes("f")) return;

      const insertCol = quoteStartIndex + 1;
      this.isAutoPrefixing = true;
      try {
        this.editor.executeEdits("auto-f-string", [
          {
            range: new monaco.Range(lineNum, insertCol, lineNum, insertCol),
            text: "f",
            forceMoveMarkers: true
          }
        ]);
      } finally {
        this.isAutoPrefixing = false;
      }
    }

    getValue() {
      return this.editor ? this.editor.getValue() : "";
    }

    setValue(code) {
      if (this.editor) {
        this.isAutoPrefixing = true;
        this.editor.setValue(code);
        this.isAutoPrefixing = false;
        this.clearHighlights();
      }
    }

    setReadOnly(readOnly) {
      if (this.editor) {
        this.editor.updateOptions({ readOnly });
      }
    }

    highlightStep(lineNumber, className = "active-step-line", focusExpr = null) {
      if (!this.editor || !lineNumber) return;
      this.editor.revealLineInCenter(lineNumber);

      const nextDecorations = [
        {
          range: new monaco.Range(lineNumber, 1, lineNumber, 1),
          options: {
            isWholeLine: true,
            className,
            linesDecorationsClassName: "active-step-glyph"
          }
        }
      ];

      if (focusExpr) {
        const model = this.editor.getModel();
        const lineContent = model.getLineContent(lineNumber);
        const colIdx = lineContent.indexOf(focusExpr);
        if (colIdx !== -1) {
          nextDecorations.push({
            range: new monaco.Range(
              lineNumber,
              colIdx + 1,
              lineNumber,
              colIdx + 1 + focusExpr.length
            ),
            options: {
              inlineClassName: "thonny-expr-focus"
            }
          });
        }
      }

      this.decorations = this.editor.deltaDecorations(this.decorations, nextDecorations);
    }

    clearHighlights() {
      if (this.editor) {
        this.decorations = this.editor.deltaDecorations(this.decorations, []);
      }
    }
  }

  window.CodeEditorManager = CodeEditorManager;
})();