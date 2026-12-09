/* Main-thread client for the Pyodide worker. */
const RUNTIME_PY = `
import builtins
import json
import linecache
import random
import re
import reprlib
import sys
import time
import traceback
import types

MAX_STEPS = 3000
MAX_OUTPUT = 200_000
FILENAME = "<user>"


class NeedInput(BaseException):
    pass


class StepLimit(BaseException):
    pass


class OutputLimit(BaseException):
    pass


_repr = reprlib.Repr()
_repr.maxstring = 60
_repr.maxother = 60
_repr.maxlist = _repr.maxtuple = _repr.maxset = 12
_repr.maxdict = 8
_repr.maxlevel = 3

_HIDDEN = (types.ModuleType, types.FunctionType, types.BuiltinFunctionType, types.MethodType, type)


def _variables(namespace):
    result = []
    for name, value in list(namespace.items()):
        if name.startswith("__") or isinstance(value, _HIDDEN):
            continue
        try:
            text = _repr.repr(value)
        except Exception:
            text = "<unprintable>"
        result.append([name, type(value).__name__, text])
    return result


def _is_user_frame(frame):
    code = frame.f_code
    return code.co_filename == FILENAME and (code.co_name == "<module>" or not code.co_name.startswith("<"))


def _format_error(exc, source):
    if isinstance(exc, SyntaxError):
        text = f'  File "main.py", line {exc.lineno}\\n'
        if exc.text:
            text += f"    {exc.text.strip()}\\n"
        return text + f"{type(exc).__name__}: {exc.msg}", exc.lineno
    linecache.cache[FILENAME] = (len(source), None, source.splitlines(True), FILENAME)
    entries = [e for e in traceback.StackSummary.extract(traceback.walk_tb(exc.__traceback__))
               if e.filename == FILENAME]
    text = ""
    if entries:
        text = "Traceback (most recent call last):\\n"
        text += "".join(traceback.format_list(entries)).replace(FILENAME, "main.py")
    text += "".join(traceback.format_exception_only(type(exc), exc)).rstrip()
    return text, (entries[-1].lineno if entries else None)


def run(source, inputs_json, debug, emit):
    inputs = json.loads(inputs_json)
    random.seed(12345)

    transcript = []
    pending = []
    steps = []
    state = {"chars": 0, "last": time.time(), "next_input": 0}

    def flush():
        current, buf = None, []
        for stream, text in pending:
            if stream != current:
                if buf:
                    emit(current, "".join(buf))
                current, buf = stream, []
            buf.append(text)
        if buf:
            emit(current, "".join(buf))
        pending.clear()
        state["last"] = time.time()

    class Out:
        def __init__(self, stream):
            self.stream = stream

        def write(self, text):
            text = str(text)
            if not text:
                return 0
            state["chars"] += len(text)
            if state["chars"] > MAX_OUTPUT:
                raise OutputLimit()
            transcript.append(text)
            pending.append((self.stream, text))
            if time.time() - state["last"] > 0.03:
                flush()
            return len(text)

        def flush(self):
            pass

    out, err = Out("stdout"), Out("stderr")

    def fake_input(prompt=""):
        out.write(str(prompt))
        index = state["next_input"]
        if index < len(inputs):
            state["next_input"] += 1
            out.write(inputs[index] + "\\n")
            return inputs[index]
        raise NeedInput()

    def snapshot(frame):
        stack = []
        while frame is not None:
            if _is_user_frame(frame):
                stack.append(frame)
            frame = frame.f_back
        stack.reverse()
        return [
            {"name": "Global" if f.f_code.co_name == "<module>" else f.f_code.co_name + "()",
             "line": f.f_lineno, "vars": _variables(f.f_locals)}
            for f in stack
        ]

    def tracer(frame, event, arg):
        if not _is_user_frame(frame):
            return None
        if event == "line":
            if len(steps) >= MAX_STEPS:
                raise StepLimit()
            steps.append({"line": frame.f_lineno, "frames": snapshot(frame), "out": state["chars"]})
        return tracer

    namespace = {"__name__": "__main__"}
    result = {"needInput": False, "error": None, "errorLine": None}
    old = (sys.stdout, sys.stderr, builtins.input)
    sys.stdout, sys.stderr, builtins.input = out, err, fake_input
    end = "finished"
    try:
        compiled = compile(source, FILENAME, "exec")
        if debug:
            sys.settrace(tracer)
        exec(compiled, namespace)
    except NeedInput:
        result["needInput"] = True
    except SystemExit:
        pass
    except StepLimit:
        end, result["error"] = "error", f"Stopped: more than {MAX_STEPS} steps. Is there an endless loop?"
    except OutputLimit:
        end, result["error"] = "error", "Stopped: the program printed too much."
    except BaseException as exc:
        end = "error"
        result["error"], result["errorLine"] = _format_error(exc, source)
    finally:
        sys.settrace(None)
        sys.stdout, sys.stderr, builtins.input = old

    if result["error"]:
        message = result["error"] + "\\n"
        transcript.append(message)
        pending.append(("stderr", message))
    flush()

    if debug and not result["needInput"]:
        steps.append({"line": None, "end": end,
                      "frames": [{"name": "Global", "line": None, "vars": _variables(namespace)}],
                      "out": sum(len(t) for t in transcript)})
        result["steps"] = steps
        result["transcript"] = "".join(transcript)
    return json.dumps(result)


def _words(text):
    return re.sub(r"[^a-z0-9]+", " ", str(text).lower()).split()


def _as_list(value):
    if value is None:
        return []
    return value if isinstance(value, list) else [value]


def _in_order(needle, haystack):
    it = iter(haystack)
    return all(word in it for word in needle)


def _contains_phrase(phrase, haystack):
    n = len(phrase)
    return n > 0 and any(haystack[i:i + n] == phrase for i in range(len(haystack) - n + 1))


def _judge(test, printed):
    words = _words(printed)
    expected = [w for item in _as_list(test.get("expect")) for w in _words(item)]
    if not _in_order(expected, words):
        return False, "The output didn't contain what was expected."
    for item in _as_list(test.get("reject")):
        if _contains_phrase(_words(item), words):
            return False, "The output contained something it shouldn't."
    return True, ""


def _run_one(compiled, source, test):
    inputs = [str(i) for i in test.get("inputs", [])]
    printed = []
    used = [0]

    class Out:
        def __init__(self, keep):
            self.keep = keep

        def write(self, text):
            text = str(text)
            if self.keep:
                printed.append(text)
                if sum(map(len, printed)) > MAX_OUTPUT:
                    raise OutputLimit()
            return len(text)

        def flush(self):
            pass

    def fake_input(prompt=""):
        if used[0] >= len(inputs):
            raise NeedInput()
        used[0] += 1
        return inputs[used[0] - 1]

    random.seed(12345)
    old = (sys.stdout, sys.stderr, builtins.input)
    sys.stdout, sys.stderr, builtins.input = Out(True), Out(False), fake_input
    problem = None
    try:
        exec(compiled, {"__name__": "__main__"})
    except NeedInput:
        problem = "The program asked for more input than this test provides."
    except SystemExit:
        pass
    except OutputLimit:
        problem = "The program printed too much."
    except BaseException as exc:
        problem = _format_error(exc, source)[0]
    finally:
        sys.stdout, sys.stderr, builtins.input = old

    output = "".join(printed)
    if problem:
        return {"passed": False, "output": output, "reason": problem}
    passed, reason = _judge(test, output)
    return {"passed": passed, "output": output, "reason": reason}


def check(source, tests_json):
    tests = json.loads(tests_json)
    try:
        compiled = compile(source, FILENAME, "exec")
    except SyntaxError as exc:
        message, line = _format_error(exc, source)
        return json.dumps({"error": message, "errorLine": line, "results": []})
    results = [_run_one(compiled, source, t) for t in tests]
    return json.dumps({"error": None, "errorLine": None, "results": results})
`;

class Runner {
  constructor({ onOutput, onReady }) {
    this.onOutput = onOutput;
    this.onReady = onReady;
    this.pending = null;
    this.start();
  }

  start() {
    const workerCode = `
      const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
      importScripts(PYODIDE_URL + "pyodide.js");

      const ready = (async () => {
        const pyodide = await loadPyodide({ indexURL: PYODIDE_URL });
        pyodide.runPython(${JSON.stringify(RUNTIME_PY)});
        self.postMessage({ type: "ready" });
        return { run: pyodide.globals.get("run"), check: pyodide.globals.get("check") };
      })();

      ready.catch((err) => self.postMessage({ type: "fatal", message: "Could not load Python: " + err }));

      self.onmessage = async (event) => {
        const msg = event.data;
        try {
          const py = await ready;
          let json;
          if (msg.type === "run") {
            const emit = (stream, text) => self.postMessage({ type: "out", stream, text });
            json = py.run(msg.code, JSON.stringify(msg.inputs), msg.debug, emit);
          } else if (msg.type === "check") {
            json = py.check(msg.code, JSON.stringify(msg.tests));
          } else {
            return;
          }
          self.postMessage({ type: "done", result: JSON.parse(json) });
        } catch (err) {
          self.postMessage({ type: "fatal", message: String((err && err.message) || err) });
        }
      };
    `;
    const blob = new Blob([workerCode], { type: "application/javascript" });
    this.worker = new Worker(URL.createObjectURL(blob));
    this.worker.onmessage = ({ data }) => {
      if (data.type === "ready") this.onReady();
      else if (data.type === "out") this.onOutput(data.text, data.stream);
      else if (data.type === "done") this.settle("resolve", data.result);
      else if (data.type === "fatal") this.settle("reject", new Error(data.message));
    };
  }

  settle(kind, value) {
    const p = this.pending;
    this.pending = null;
    if (p) p[kind](value);
  }

  run(code, inputs, debug) {
    return new Promise((resolve, reject) => {
      this.pending = { resolve, reject };
      this.worker.postMessage({ type: "run", code, inputs, debug });
    });
  }

  check(code, tests) {
    return new Promise((resolve, reject) => {
      this.pending = { resolve, reject };
      this.worker.postMessage({ type: "check", code, tests });
    });
  }

  /** Kills the running program and boots a fresh interpreter. */
  stop() {
    this.worker.terminate();
    this.settle("reject", new Error("stopped"));
    this.start();
  }
}