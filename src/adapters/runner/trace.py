"""Execute a single practice cell. This file runs inside a disposable Pyodide worker."""
import contextlib
import io
import json
import reprlib
import sys
import traceback


class LimitedBuffer(io.StringIO):
    def write(self, text):
        if self.tell() + len(text) > 24000:
            raise RuntimeError("输出超过 24000 个字符，请检查循环或减少打印。")
        return super().write(text)


def evaluate_cell(source, stdin):
    output, errors = LimitedBuffer(), LimitedBuffer()
    steps, previous = [], {}
    lines = source.splitlines()
    filename = "practice.py"
    namespace = {"__name__": "__main__", "__file__": filename}
    old_stdin = sys.stdin
    sys.stdin = io.StringIO(stdin)
    ok = True

    def capture(frame, event, arg):
        if frame.f_code.co_filename != filename or len(steps) >= 50:
            return None
        if event in ("line", "return", "exception"):
            n = previous.pop(frame, None)
            if n is not None:
                variables = {}
                for name, value in frame.f_locals.items():
                    if name.startswith("_") or callable(value) or type(value).__name__ == "module":
                        continue
                    if type(value) in (str, int, float, bool, list, dict, tuple, set, type(None)):
                        variables[name] = type(value).__name__ + " · " + reprlib.repr(value)[:130]
                    if len(variables) >= 10:
                        break
                steps.append({"line": n, "code": lines[n - 1][:180], "variables": variables})
            if event == "line" and 0 < frame.f_lineno <= len(lines):
                previous[frame] = frame.f_lineno
        return capture

    try:
        with contextlib.redirect_stdout(output), contextlib.redirect_stderr(errors):
            program = compile(source, filename, "exec")
            sys.settrace(capture)
            try:
                exec(program, namespace)
            finally:
                sys.settrace(None)
    except BaseException as exc:
        ok = False
        tb = exc.__traceback__
        errors = io.StringIO("".join(traceback.format_exception(type(exc), exc, tb.tb_next if tb else None))[-5500:])
    finally:
        sys.stdin = old_stdin
    return json.dumps(dict(ok=ok, stdout=output.getvalue(), stderr=errors.getvalue(), trace=steps), ensure_ascii=True)


evaluate_cell(_ca_code, _ca_stdin)
