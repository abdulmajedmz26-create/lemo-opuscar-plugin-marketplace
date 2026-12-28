#!/usr/bin/env python3
"""Keep this repository's copy of the Lemo-Opuscar plugin in step with upstream.

  python3 scripts/sync_upstream.py [REF]    copy the plugin at REF (branch, tag or commit; default: main)
  python3 scripts/sync_upstream.py --check  change nothing; fail if the copy, the bundle or the docs disagree

Needs Python 3.12+ and git.
"""
import argparse
import io
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import zipfile
from pathlib import Path

UPSTREAM = "https://github.com/lemomo-ai/lemo-opuscar.git"
ROOT = Path(__file__).resolve().parent.parent
PLUGIN = ROOT / "plugins" / "lemo-opuscar"
BUNDLE = ROOT / "lemo-opuscar.plugin"
DOCS = [ROOT / "README.md", ROOT / "NOTICE.md"]
COMMIT = re.compile(r"(commit `)([0-9a-f]{7,40})(`)")


def git(repo, *args):
    return subprocess.run(["git", "-C", str(repo), *args], check=True, stdout=subprocess.PIPE).stdout


def clone_upstream(folder):
    # no background maintenance: it would still be writing while the temporary folder is deleted
    subprocess.run(["git", "clone", "--quiet", "--filter=blob:none", "--no-checkout", "-c", "maintenance.auto=false",
                    "-c", "gc.auto=0", UPSTREAM, str(folder)], check=True)


def resolve(repo, ref):
    for name in (f"refs/remotes/origin/{ref}", ref):
        found = subprocess.run(["git", "-C", str(repo), "rev-parse", "--verify", "--quiet", "--end-of-options",
                                f"{name}^{{commit}}"], stdout=subprocess.PIPE, text=True)
        if found.returncode == 0:
            return found.stdout.strip()
    sys.exit(f"error: upstream has no branch, tag or commit named {ref!r}")


def extract_plugin(repo, commit, folder):
    with tarfile.open(fileobj=io.BytesIO(git(repo, "archive", f"{commit}:plugin"))) as tar:
        tar.extractall(folder, filter="data")


def read_folder(folder):
    return {p.relative_to(folder).as_posix(): p.read_bytes() for p in folder.rglob("*") if p.is_file()}


def read_bundle():
    with zipfile.ZipFile(BUNDLE) as bundle:
        return {i.filename: bundle.read(i) for i in bundle.infolist() if not i.is_dir()}


def write_bundle(files):
    # fixed timestamps and order, so the same files always give the same bundle
    with zipfile.ZipFile(BUNDLE, "w", zipfile.ZIP_DEFLATED) as bundle:
        for name in sorted(files):
            info = zipfile.ZipInfo(name)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            bundle.writestr(info, files[name])


def recorded_commit():
    """The upstream commit that README.md and NOTICE.md name; both must name the same one."""
    named = {}
    for doc in DOCS:
        found = {m[1] for m in COMMIT.findall(doc.read_text(encoding="utf-8"))}
        if len(found) != 1:
            sys.exit(f"error: {doc.name} must name exactly one upstream commit, as: commit `abc1234`")
        named[doc.name] = found.pop()
    if len(set(named.values())) != 1:
        sys.exit(f"error: the docs name different upstream commits: {named}")
    return next(iter(named.values()))


def differences(ours, theirs):
    return sorted(name for name in ours.keys() | theirs.keys() if ours.get(name) != theirs.get(name))


def check():
    commit = recorded_commit()
    ours = read_folder(PLUGIN)
    with tempfile.TemporaryDirectory() as tmp:
        repo, plugin = Path(tmp, "repo"), Path(tmp, "plugin")
        clone_upstream(repo)
        extract_plugin(repo, resolve(repo, commit), plugin)
        problems = [f"plugins/lemo-opuscar/{n} differs from upstream {commit}"
                    for n in differences(ours, read_folder(plugin))]
    problems += [f"{n} differs between lemo-opuscar.plugin and plugins/lemo-opuscar/"
                 for n in differences(ours, read_bundle())]
    if problems:
        sys.exit("\n".join(f"error: {p}" for p in problems)
                 + f"\nTo restore the copy: python3 scripts/sync_upstream.py {commit}")
    print(f"ok: the plugin folder and the bundle match upstream {commit}")


def sync(ref):
    old = recorded_commit()
    with tempfile.TemporaryDirectory() as tmp:
        repo, plugin = Path(tmp, "repo"), Path(tmp, "plugin")
        clone_upstream(repo)
        commit = resolve(repo, ref)
        extract_plugin(repo, commit, plugin)
        short = git(repo, "rev-parse", "--short=7", commit).decode().strip()
        licence_changed = bool(git(repo, "diff", "--name-only", resolve(repo, old), commit, "--", "LICENSE"))
        # everything is downloaded; only now touch the repository
        shutil.rmtree(PLUGIN)
        shutil.copytree(plugin, PLUGIN)
    files = read_folder(PLUGIN)
    if differences(files, read_bundle()):
        write_bundle(files)
    for doc in DOCS:
        doc.write_text(COMMIT.sub(rf"\g<1>{short}\g<3>", doc.read_text(encoding="utf-8")), encoding="utf-8")
    print(f"synced: {old} -> {short}")
    if licence_changed:
        print("! upstream's LICENSE changed: read it and update NOTICE.md if needed")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("ref", nargs="?", default="main")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    check() if args.check else sync(args.ref)


if __name__ == "__main__":
    main()
