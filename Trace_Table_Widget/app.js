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