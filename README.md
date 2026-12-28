# lemo-opuscar-plugin-marketplace

A Claude Code plugin marketplace with one plugin: an unmodified copy of
[Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) by Lemomo (LemoLab), which makes short films in code.
This is not the official repository.

## Install

```
claude plugin marketplace add abdulmajedmz26-create/lemo-opuscar-plugin-marketplace
claude plugin install lemo-opuscar@lemo-opuscar-plugin-marketplace
```

The plugin here is a fixed copy (upstream commit `439b98a`). When it runs, its setup script downloads the latest
film library from the official repository. It needs Node 20+, ffmpeg 7+ and Python 3.11+ (or uv).

`lemo-opuscar.plugin` is the same plugin as a single file, for saving to a claude.ai account.

## Licence

The plugin belongs to its authors, and its skill guide may be shared for non-commercial purposes only.
See [NOTICE.md](NOTICE.md).
