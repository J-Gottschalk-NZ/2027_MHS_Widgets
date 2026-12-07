/* Renders the Test Plan table before and after running "Test". */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatExpected(test) {
  const items = [].concat(test.expect ?? []);
  if (!items.length) return "—";
  return items.join(", ");
}

function renderTests(root, tests, result = null, onDebug = null) {
  root.textContent = "";

  if (!tests || !tests.length) {
    root.append(el("div", "test-summary", "Pick a challenge from the dropdown to view its test plan."));
    return;
  }

  // Top banner
  if (!result) {
    root.append(el("div", "test-summary", "Review the test plan below, then press ✔ Test to check your program."));
  } else if (result.error) {
    root.append(el("div", "test-summary fail", "Your code has an error, so the tests couldn't run."));
    root.append(el("pre", "test-detail stderr", result.error));
  } else {
    const passedCount = result.results.filter((r) => r.passed).length;
    const all = passedCount === tests.length;
    root.append(
      el(
        "div",
        "test-summary " + (all ? "pass" : "fail"),
        all ? `🎉 All ${tests.length} tests passed!` : `${passedCount} of ${tests.length} tests passed. Keep going!`
      )
    );
  }

  // 3-column Test Plan table
  const table = el("table", "test-plan-table");
  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  for (const label of ["Test Case", "Expected Value", "Results"]) {
    headRow.append(el("th", "", label));
  }
  thead.append(headRow);
  table.append(thead);

  const tbody = document.createElement("tbody");

  tests.forEach((test, i) => {
    const r = result && !result.error ? result.results[i] : null;
    const tr = el("tr", r ? (r.passed ? "pass" : "fail") : "");

    // Column 1: Test Case (Input only)
    const tdCase = el("td", "tp-case");
    const inputsText = test.inputs?.length ? test.inputs.join(", ") : "None";
    tdCase.append(el("div", "tp-title", `Input: ${inputsText}`));
    tr.append(tdCase);

    // Column 2: Expected Value
    const tdExpected = el("td", "tp-expected");
    tdExpected.append(el("div", "tp-expect-text", formatExpected(test)));
    if (test.reject) {
      const rejected = [].concat(test.reject).join(", ");
      tdExpected.append(el("div", "tp-reject", `Must not contain: ${rejected}`));
    }
    tr.append(tdExpected);

    // Column 3: Results (blank until tested)
    const tdResult = el("td", "tp-result");
    if (!r) {
      tdResult.append(el("span", "tp-pending", ""));
    } else if (r.passed) {
      tdResult.append(el("div", "tp-status pass", "✔ Pass"));
    } else {
      tdResult.append(el("div", "tp-status fail", "✘ Fail"));
      if (r.reason) {
        tdResult.append(el("div", "tp-reason", r.reason));
      }
      const actualBox = el("pre", "test-detail", r.output ? r.output : "(nothing was printed)");
      tdResult.append(actualBox);
      if (onDebug) {
        const btn = el("button", "btn small accent", "🐞 Debug");
        btn.onclick = () => onDebug(test.inputs || []);
        tdResult.append(btn);
      }
    }
    tr.append(tdResult);

    tbody.append(tr);
  });

  table.append(tbody);
  root.append(table);
}