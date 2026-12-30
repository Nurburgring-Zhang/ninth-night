"""Read the shipped suite list and run it again, leaving recorded evidence untouched."""
from pathlib import Path
import subprocess, json, sys

def main():
    root = Path(__file__).resolve().parents[1]
    names = json.loads((root / "tests/audit-r8.json").read_text(encoding="utf-8"))["automatedSuites"]
    problems = []
    for i, name in enumerate(names, start=1):
        script = root / "tests" / (name + ".mjs")
        if script.parent != root / "tests" or not script.is_file():
            raise ValueError(name)
        print(f"[{i:02d}/{len(names)}] {name}", flush=True)
        try:
            subprocess.run(["node", "--expose-gc", str(script)], cwd=root, stdout=subprocess.DEVNULL, check=True)
        except subprocess.CalledProcessError:
            problems.append(name)
    print(f"{len(names) - len(problems)} passed, {len(problems)} failed", *problems)
    return bool(problems)

if __name__ == "__main__":
    sys.exit(main())
