# lemo-opuscar-plugin-marketplace

An unofficial Claude Code plugin marketplace with one plugin: an unmodified copy of `plugin/` from
https://github.com/lemomo-ai/lemo-opuscar.

## Rules

- Never hand-edit `plugins/lemo-opuscar/` or `lemo-opuscar.plugin`. They are upstream's files; plugin fixes belong upstream.
- To update them, run the sync script. It also rebuilds the bundle and updates the commit named in `README.md` and `NOTICE.md`.
- In both of those files, keep the commit written as "commit `abc1234`": the script finds it by that wording.
- Keep `NOTICE.md`. `SKILL.md` is CC BY-NC 4.0 (non-commercial sharing only). If the sync script says upstream's
  LICENSE changed, read it and update the notice.

## Commands

```
python3 scripts/sync_upstream.py [REF]     # copy from upstream; REF is a branch, tag or commit (default: main)
python3 scripts/sync_upstream.py --check   # copy, bundle and docs agree?
claude plugin validate .                   # marketplace manifest
claude plugin validate plugins/lemo-opuscar
```

`.github/workflows/check.yml` runs the check and both validations on every push and pull request. The validator's missing
version and icon warnings are expected: upstream sets neither.
