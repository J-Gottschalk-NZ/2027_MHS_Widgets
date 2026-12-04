/**
 * js/worker_builder.js
 * Spawns a Pyodide Web Worker via Blob URL so it works over file:// as well as http(s)://.
 */

(function () {
  const TRACER_PYTHON_CODE = `
import ast
import io
import json
import sys
import traceback


class NeedInputException(EOFError):
    def __init__(self, prompt: str):
        super().__init__(prompt)
        self.prompt = prompt


def _build_input_handler(provided_inputs):
    input_iter = iter(provided_inputs or [])

    def custom_input(prompt=""):
        if prompt:
            print(prompt, end="")
        try:
            val = next(input_iter)
            print(val)
            return val
        except StopIteration:
            raise NeedInputException(str(prompt))

    return custom_input


def _capture_variables(namespace: dict) -> list:
    variables = []
    for name, value in namespace.items():
        if (
            not name.startswith("__")
            and name != "input"
            and not callable(value)
            and type(value).__name__ != "module"
        ):
            variables.append(
                {
                    "name": name,
                    "value": repr(value),
                    "type": type(value).__name__,
                }
            )
    return variables


def _extract_line_metadata(source_code: str) -> dict:
    meta = {}
    lines = source_code.splitlines()
    try:
        tree = ast.parse(source_code)
    except SyntaxError:
        return meta

    for node in ast.walk(tree):
        lineno = getattr(node, "lineno", None)
        if not lineno or lineno > len(lines):
            continue

        if isinstance(node, ast.Assign):
            rhs = ast.get_source_segment(source_code, node.value) or ""
            targets = ", ".join(
                ast.get_source_segment(source_code, t) or "variable"
                for t in node.targets
            )
            meta[lineno] = {
                "focus": rhs.strip(),
                "explanation": f"Evaluating <code>{rhs.strip()}</code> and storing the result in <code>{targets}</code>.",
            }
        elif isinstance(node, ast.AugAssign):
            rhs = ast.get_source_segment(source_code, node.value) or ""
            target = ast.get_source_segment(source_code, node.target) or "variable"
            meta[lineno] = {
                "focus": lines[lineno - 1].strip(),
                "explanation": f"Updating <code>{target}</code> using <code>{rhs.strip()}</code>.",
            }
        elif isinstance(node, (ast.If, ast.While)):
            cond = ast.get_source_segment(source_code, node.test) or ""
            kind = "if" if isinstance(node, ast.If) else "while"
            meta[lineno] = {
                "focus": cond.strip(),
                "explanation": f"Checking <code>{kind}</code> condition <code>{cond.strip()}</code> (True or False).",
            }
        elif isinstance(node, ast.For):
            target = ast.get_source_segment(source_code, node.target) or ""
            iter_src = ast.get_source_segment(source_code, node.iter) or ""
            meta[lineno] = {
                "focus": f"{target} in {iter_src}".strip(),
                "explanation": f"Getting next item for <code>{target}</code> from <code>{iter_src}</code>.",
            }
        elif isinstance(node, ast.Expr) and isinstance(node.value, ast.Call):
            call_src = ast.get_source_segment(source_code, node.value) or ""
            if call_src.startswith("print("):
                meta[lineno] = {
                    "focus": call_src.strip(),
                    "explanation": "Printing output to the console.",
                }
            else:
                meta[lineno] = {
                    "focus": call_src.strip(),
                    "explanation": f"Calling <code>{call_src.strip()}</code>.",
                }

    return meta


def run_code(source_code: str, provided_inputs: list) -> str:
    stdout_buf = io.StringIO()
    old_stdout = sys.stdout
    sys.stdout = stdout_buf

    user_ns = {
        "__name__": "__main__",
        "input": _build_input_handler(provided_inputs),
    }
    error_info = None

    try:
        compiled = compile(source_code, "<student_code>", "exec")
        exec(compiled, user_ns)
    except NeedInputException as exc:
        error_info = {"need_input": True, "prompt": exc.prompt}
    except Exception:
        error_info = {"traceback": traceback.format_exc()}
    finally:
        sys.stdout = old_stdout

    return json.dumps(
        {
            "stdout": stdout_buf.getvalue(),
            "error": error_info,
            "vars": _capture_variables(user_ns),
        }
    )


def trace_code(source_code: str, provided_inputs: list, max_steps: int = 400) -> str:
    stdout_buf = io.StringIO()
    old_stdout = sys.stdout
    sys.stdout = stdout_buf

    line_meta = _extract_line_metadata(source_code)
    steps = []

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != "<student_code>":
            return tracer
        if event == "line":
            if len(steps) >= max_steps:
                raise RuntimeError(
                    f"Step limit reached ({max_steps} steps). Check for an infinite loop!"
                )
            lineno = frame.f_lineno
            info = line_meta.get(lineno, {})
            steps.append(
                {
                    "line": lineno,
                    "stdout": stdout_buf.getvalue(),
                    "vars": _capture_variables(frame.f_locals),
                    "focus": info.get("focus"),
                    "explanation": info.get(
                        "explanation", f"Executing line {lineno}."
                    ),
                }
            )
        return tracer

    user_ns = {
        "__name__": "__main__",
        "input": _build_input_handler(provided_inputs),
    }
    error_info = None

    try:
        compiled = compile(source_code, "<student_code>", "exec")
        sys.settrace(tracer)
        exec(compiled, user_ns)
    except NeedInputException as exc:
        error_info = {"need_input": True, "prompt": exc.prompt}
    except Exception:
        error_info = {"traceback": traceback.format_exc()}
    finally:
        sys.settrace(None)
        sys.stdout = old_stdout

    if not error_info:
        steps.append(
            {
                "line": None,
                "stdout": stdout_buf.getvalue(),
                "vars": _capture_variables(user_ns),
                "focus": None,
                "explanation": "Program finished executing! Press <strong>Back</strong> to review or <strong>Esc</strong> to edit.",
            }
        )

    return json.dumps(
        {
            "steps": steps,
            "error": error_info,
        }
    )
`;

  function createPythonWorker() {
    const workerScript = `
      importScripts("https://cdn.jsdelivr.net/pyodide/v0.26.2/full/pyodide.js");

      let pyodide = null;
      const tracerSource = ${JSON.stringify(TRACER_PYTHON_CODE)};

      async function initPyodide() {
        try {
          pyodide = await loadPyodide();
          await pyodide.runPythonAsync(tracerSource);
          self.postMessage({ type: "ready" });
        } catch (err) {
          self.postMessage({ type: "init_error", error: String(err) });
        }
      }

      initPyodide();

      self.onmessage = async (event) => {
        const { type, code, inputs } = event.data;
        if (!pyodide) return;

        pyodide.globals.set("_req_code", code);
        pyodide.globals.set("_req_inputs", pyodide.toPy(inputs || []));

        try {
          if (type === "run") {
            const resultJson = await pyodide.runPythonAsync("run_code(_req_code, _req_inputs)");
            self.postMessage({ type: "run_result", payload: JSON.parse(resultJson) });
          } else if (type === "trace") {
            const traceJson = await pyodide.runPythonAsync("trace_code(_req_code, _req_inputs)");
            self.postMessage({ type: "trace_result", payload: JSON.parse(traceJson) });
          }
        } catch (err) {
          self.postMessage({
            type: type === "run" ? "run_result" : "trace_result",
            payload: { stdout: "", steps: [], error: { traceback: String(err) }, vars: [] }
          });
        }
      };
    `;

    const blob = new Blob([workerScript], { type: "application/javascript" });
    return new Worker(URL.createObjectURL(blob));
  }

  window.createPythonWorker = createPythonWorker;
})();