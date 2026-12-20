# Runtime helpers for the in-browser Python (Pyodide). Loaded once per interpreter.
# run_cell: execute code notebook-style (last expression is displayed, plots captured).
# grade:    run the learner's code and the model solution in fresh namespaces and compare.
import ast
import base64
import io
import json
import math
import sys
import traceback
import warnings

# Pyodide-specific noise from threadpoolctl (scikit-learn) on first use; not useful to learners.
warnings.filterwarnings("ignore", message=".*JsProxy.as_object_map", category=RuntimeWarning)
# Raised inside Pyodide's matplotlib build on every savefig(); not caused by learner code.
warnings.filterwarnings("ignore", message=".*[xy] parameter as float was deprecated")

MAX_ROWS = 50
_session = {}


def _new_ns():
    return {"__name__": "__main__"}


def reset_session():
    global _session
    _session = _new_ns()


def _table(obj):
    """DataFrame/Series -> {'columns','rows','shape','index'} for the UI table."""
    import pandas as pd

    df = obj.to_frame() if isinstance(obj, pd.Series) else obj
    show = df.head(MAX_ROWS)
    named_index = not isinstance(show.index, pd.RangeIndex) or any(n is not None for n in show.index.names)
    if named_index:
        show = show.reset_index()
    rows = []
    for rec in show.itertuples(index=False, name=None):
        rows.append([_cell(v) for v in rec])
    return {"kind": "table", "columns": [str(c) for c in show.columns], "rows": rows, "shape": list(df.shape)}


def _cell(v):
    try:
        import pandas as pd

        if v is None or (not isinstance(v, (str, bytes)) and pd.isna(v)):
            return None
    except (TypeError, ValueError):
        pass
    if isinstance(v, bool):
        return str(v)
    if isinstance(v, int):
        return v
    if isinstance(v, float):
        return v if math.isfinite(v) else str(v)
    try:
        import numpy as np

        if isinstance(v, np.integer):
            return int(v)
        if isinstance(v, np.floating):
            f = float(v)
            return f if math.isfinite(f) else str(f)
    except ImportError:
        pass
    return str(v)


def _display(value):
    if value is None:
        return None
    try:
        import numpy as np

        if isinstance(value, np.generic):
            value = value.item()
    except ImportError:
        pass
    mod = type(value).__module__ or ""
    if mod.startswith("pandas") and type(value).__name__ in ("DataFrame", "Series"):
        return _table(value)
    text = repr(value)
    if len(text) > 5000:
        text = text[:5000] + " …"
    return {"kind": "text", "text": text}


def _figures():
    if "matplotlib.pyplot" not in sys.modules:
        return []
    plt = sys.modules["matplotlib.pyplot"]
    out = []
    for num in plt.get_fignums():
        fig = plt.figure(num)
        buf = io.BytesIO()
        with warnings.catch_warnings():
            # Matplotlib 3.10's Agg backend warns about float pixel sizes with bbox_inches="tight"; harmless.
            warnings.simplefilter("ignore", DeprecationWarning)
            fig.savefig(buf, format="png", dpi=110, bbox_inches="tight")
        out.append(base64.b64encode(buf.getvalue()).decode("ascii"))
    plt.close("all")
    return out


def _format_error(exc, code=""):
    tb = traceback.extract_tb(exc.__traceback__)
    frames = [f for f in tb if f.filename == "<your code>"]
    lines = []
    if frames:
        f = frames[-1]
        src = code.splitlines()
        text = src[f.lineno - 1].strip() if f.lineno and 0 < f.lineno <= len(src) else (f.line or "")
        lines.append(f"Line {f.lineno}: {text}".rstrip())
    msg = "".join(traceback.format_exception_only(type(exc), exc)).strip()
    if isinstance(exc, SyntaxError):
        return msg.replace('File "<your code>", line', "Line")
    lines.append(msg)
    return "\n".join(lines)


def _setup_plots(fresh=True):
    """Use the non-interactive backend; plt.show() is a no-op because figures are captured after each run.
    Fresh runs also reset styling, so a seaborn theme set in one cell doesn't leak into the next."""
    import matplotlib

    matplotlib.use("agg")
    if fresh:
        matplotlib.rcdefaults()
    import matplotlib.pyplot as plt

    plt.show = lambda *args, **kwargs: None


def _exec(code, ns):
    """Execute code; return (display_value, error_text)."""
    tree = ast.parse(code, "<your code>", "exec")
    last = None
    if tree.body and isinstance(tree.body[-1], ast.Expr):
        last = ast.Expression(tree.body.pop().value)
    exec(compile(tree, "<your code>", "exec"), ns)
    if last is not None:
        return eval(compile(last, "<your code>", "eval"), ns)
    return None


def run_cell(code, use_session=False):
    _setup_plots(fresh=not use_session)
    ns = _session if use_session else _new_ns()
    out = io.StringIO()
    old = sys.stdout, sys.stderr
    sys.stdout = sys.stderr = out
    display = error = None
    try:
        display = _display(_exec(code, ns))
    except BaseException as exc:  # noqa: BLE001 - show any error to the learner
        error = _format_error(exc, code)
    finally:
        sys.stdout, sys.stderr = old
    stdout = out.getvalue()
    if len(stdout) > 20000:
        stdout = stdout[:20000] + "\n… (output truncated)"
    return json.dumps({"stdout": stdout, "display": display, "error": error, "figures": _figures()})


# ---------- grading ----------

def _canon(v):
    """Turn a result into plain Python data for comparison."""
    try:
        import numpy as np
        import pandas as pd
    except ImportError:
        np = pd = None
    if pd is not None:
        if isinstance(v, pd.Series):
            v = v.to_frame()
        if isinstance(v, pd.DataFrame):
            df = v
            idx = df.index
            if isinstance(idx, pd.MultiIndex) or idx.name is not None or not pd.api.types.is_integer_dtype(idx):
                # Meaningful labels (group keys, names): compare them as columns.
                df = df.reset_index()
            else:
                # Unnamed integer row numbers (e.g. left over after filtering/sorting) carry no meaning.
                df = df.reset_index(drop=True)
            return {"__table__": [[_scalar(x) for x in rec] for rec in df.itertuples(index=False, name=None)], "ncols": df.shape[1]}
        if isinstance(v, pd.Index):
            v = list(v)
    if np is not None and isinstance(v, np.ndarray):
        v = v.tolist()
    if isinstance(v, (list, tuple, set, frozenset)):
        items = [_canon(x) for x in v]
        return sorted(items, key=repr) if isinstance(v, (set, frozenset)) else items
    if isinstance(v, dict):
        return {str(k): _canon(x) for k, x in v.items()}
    return _scalar(v)


def _scalar(v):
    try:
        import numpy as np

        if isinstance(v, np.generic):
            v = v.item()
    except ImportError:
        pass
    try:
        import pandas as pd

        if isinstance(v, pd.Timestamp):
            return str(v.date()) if v == v.normalize() else str(v)
        if v is None or (not isinstance(v, (str, bytes, list, dict, tuple)) and pd.isna(v)):
            return None
    except (ImportError, TypeError, ValueError):
        pass
    return v


def _num_eq(a, b, tol):
    if isinstance(a, bool) or isinstance(b, bool):
        return a == b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        if isinstance(a, float) and isinstance(b, float) and math.isnan(a) and math.isnan(b):
            return True
        return abs(a - b) <= tol + 1e-9 * max(1.0, abs(b))
    return False


def _kind(v):
    if isinstance(v, dict) and "__table__" in v:
        return "a DataFrame/Series"
    return {list: "a list", dict: "a dict", str: "a string", type(None): "None"}.get(type(v), type(v).__name__)


def _same(a, b, tol, order):
    if isinstance(b, dict) and "__table__" in b and not (isinstance(a, dict) and "__table__" in a):
        return False, f"Expected a DataFrame or Series, but your result is {_kind(a)}."
    if isinstance(a, dict) and "__table__" in a:
        if not (isinstance(b, dict) and "__table__" in b):
            return False, f"Expected {_kind(b)}, but your result is a DataFrame/Series."
        ra, rb = a["__table__"], b["__table__"]
        if a["ncols"] != b["ncols"]:
            return False, f"Your result has {a['ncols']} column(s) (counting a named index); expected {b['ncols']}."
        if len(ra) != len(rb):
            return False, f"Your result has {len(ra)} row(s); expected {len(rb)}."
        if not order:
            ra, rb = sorted(ra, key=_sort_key), sorted(rb, key=_sort_key)
        for i, (x, y) in enumerate(zip(ra, rb)):
            if not all(_atom_eq(p, q, tol) for p, q in zip(x, y)):
                return False, f"Row {i + 1} differs: got {x}, expected {y}." if order else "Same shape, but some values differ."
        return True, None
    if isinstance(b, list):
        if not isinstance(a, list):
            return False, f"Expected a list-like result, but your result is {_kind(a)}."
        if len(a) != len(b):
            return False, f"Your result has {len(a)} item(s); expected {len(b)}."
        aa, bb = (a, b) if order else (sorted(a, key=_sort_key), sorted(b, key=_sort_key))
        for x, y in zip(aa, bb):
            ok, _ = _same(x, y, tol, True)
            if not ok:
                return False, "Same length, but some items differ."
        return True, None
    if isinstance(b, dict):
        if not isinstance(a, dict):
            return False, f"Expected a dict, but your result is {_kind(a)}."
        if set(a) != set(b):
            return False, f"Keys differ: expected {sorted(b)}."
        for k in b:
            ok, _ = _same(a[k], b[k], tol, order)
            if not ok:
                return False, f"Value for key {k!r} differs."
        return True, None
    return (True, None) if _atom_eq(a, b, tol) else (False, None)


def _atom_eq(a, b, tol):
    if isinstance(a, (dict, list)) or isinstance(b, (dict, list)):
        return _same(a, b, tol, True)[0]
    if a is None or b is None:
        return a is b
    if _num_eq(a, b, tol):
        return True
    if isinstance(a, str) and isinstance(b, str):
        return a.strip() == b.strip()
    return a == b


def _sort_key(row):
    return repr([(0, x) if isinstance(x, (int, float)) and not isinstance(x, bool) else (1, str(x)) for x in (row if isinstance(row, list) else [row])])


def grade(user_code, solution, var="result", check="", tol=1e-6, order=False):
    """Returns JSON: {correct, message, user: run_cell output, expected: display of solution value}."""
    _setup_plots()
    sol_ns = _new_ns()
    old = sys.stdout, sys.stderr
    sys.stdout = sys.stderr = io.StringIO()
    try:
        _exec(solution, sol_ns)
    except BaseException as exc:  # noqa: BLE001 - a content bug; report instead of crashing
        empty = {"stdout": "", "display": None, "error": None, "figures": []}
        return json.dumps({"correct": False, "message": "The model solution failed (content bug): " + _format_error(exc, solution), "run": empty, "expected": None})
    finally:
        sys.stdout, sys.stderr = old
    _figures()

    ns = _new_ns()
    out = io.StringIO()
    sys.stdout = sys.stderr = out
    display = error = None
    try:
        display = _display(_exec(user_code, ns))
    except BaseException as exc:  # noqa: BLE001
        error = _format_error(exc, user_code)
    finally:
        sys.stdout, sys.stderr = old
    expected = _display(sol_ns.get(var)) if var else None

    def done(correct, message=None):
        # Figures are captured (and closed) last, so `check` code can inspect plt.gcf().
        run = {"stdout": out.getvalue()[:20000], "display": display, "error": error, "figures": _figures()}
        return json.dumps({"correct": correct, "message": message, "run": run, "expected": expected})

    if error:
        return done(False, "Your code raised an error (see output).")
    if var:
        if var not in ns:
            return done(False, f"Store your answer in a variable named `{var}`.")
        ok, msg = _same(_canon(ns[var]), _canon(sol_ns[var]), tol, order)
        if not ok:
            return done(False, msg or f"`{var}` doesn't match the expected value.")
    if check:
        try:
            sys.stdout = sys.stderr = io.StringIO()
            exec(compile(check, "<check>", "exec"), ns)
        except AssertionError as exc:
            return done(False, str(exc) or "A check on your code failed.")
        except BaseException as exc:  # noqa: BLE001
            return done(False, f"A check on your code failed: {type(exc).__name__}: {exc}")
        finally:
            sys.stdout, sys.stderr = old
    return done(True)


reset_session()
