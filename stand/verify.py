"""Reproduce the published experiments using the Python that starts this script."""
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent


def main():
    if sys.version_info < (3, 10):
        sys.exit("Python 3.10+ is required.")
    for path in ("research/run.py", "shift/run.py"):
        print(f"Checking {path}", flush=True)
        subprocess.run([sys.executable, "-B", path, "--check"], cwd=ROOT, check=True)
    subprocess.run([sys.executable, "-B", "shift/make_report.py", "--check"], cwd=ROOT, check=True)
    subprocess.run([sys.executable, "-B", "shift/network_model.py", "--check"], cwd=ROOT, check=True)
    subprocess.run([sys.executable, "-B", "live_economics/build.py", "--check"], cwd=ROOT, check=True)
    subprocess.run([sys.executable, "-B", "briefing/refresh.py", "--check"], cwd=ROOT, check=True)
    for suite in ("research", "shift"):
        subprocess.run(
            [sys.executable, "-B", "-m", "unittest", "discover", "-p", "test_*.py"],
            cwd=ROOT / suite, check=True,
        )


if __name__ == "__main__":
    main()
