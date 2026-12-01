#!/usr/bin/env python3
"""Tests for pr-done.sh's merge-state items.

Run: `python3 .claude/skills/pr-review-loop/scripts/pr-done.test.py`

The script runs against a fake `gh` first on PATH. It prints what the real `gh` would print once its
`--jq` filter has run, for an open PR approved on its head with no threads, no Codex summary and green
checks, so the merge state is the only thing that varies.
"""
import os
import pathlib
import stat
import subprocess
import tempfile
import unittest

SCRIPT = pathlib.Path(__file__).with_name("pr-done.sh")
URL = "https://github.com/Fyxer-AI/web-app/pull/1"
HEAD = "aa5bd91d23" + "0" * 30

FAKE_GH = f"""#!/usr/bin/env bash
case "$1 $2" in
  "pr view") echo "OPEN|{HEAD}|$FAKE_MERGEABLE|$FAKE_MERGE_STATE|staging" ;;
  "pr checks") ;;
  api\\ *) case "$*" in
      *pulls/1/reviews*) printf 'someone\\tUser\\tAPPROVED\\t{HEAD}\\n' ;;
      *issues/1/comments*) [ -z "${{FAKE_CODEX_FAIL:-}}" ] || exit 1 ;;
    esac ;;
esac
"""


def run(mergeable: str, merge_state: str, codex_fail: str = "") -> tuple[int, str]:
    with tempfile.TemporaryDirectory() as tmp:
        gh = pathlib.Path(tmp, "gh")
        gh.write_text(FAKE_GH)
        gh.chmod(gh.stat().st_mode | stat.S_IXUSR)
        env = {
            **os.environ,
            "PATH": f"{tmp}:{os.environ['PATH']}",
            "FAKE_MERGEABLE": mergeable,
            "FAKE_MERGE_STATE": merge_state,
            "FAKE_CODEX_FAIL": codex_fail,
        }
        result = subprocess.run(["bash", str(SCRIPT), URL], cwd=tmp, env=env, capture_output=True, text=True)
        return result.returncode, result.stdout


class MergeState(unittest.TestCase):
    def test_mergeable_is_done(self):
        code, out = run("MERGEABLE", "CLEAN")
        self.assertEqual(code, 0, out)
        self.assertEqual(out, "done: approved on aa5bd91d23, no open threads, checks green\n")

    def test_conflicting_is_open_work(self):
        code, out = run("CONFLICTING", "DIRTY")
        self.assertEqual(code, 1, out)
        self.assertEqual(out, "merge conflict with staging: merge staging into the branch and resolve\n")

    def test_dirty_alone_is_a_conflict(self):
        code, out = run("UNKNOWN", "DIRTY")
        self.assertEqual(code, 1, out)
        self.assertEqual(out, "merge conflict with staging: merge staging into the branch and resolve\n")

    def test_unknown_is_waiting(self):
        code, out = run("UNKNOWN", "UNKNOWN")
        self.assertEqual(code, 3, out)
        self.assertEqual(out, "mergeability still being computed\n")


class CodexSummary(unittest.TestCase):
    def test_failed_codex_read_is_a_gh_failure(self):
        code, out = run("MERGEABLE", "CLEAN", codex_fail="1")
        self.assertEqual(code, 2, out)
        self.assertEqual(out, "")


if __name__ == "__main__":
    unittest.main()
