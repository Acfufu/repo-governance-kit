# Recipe 05 — Cross-Platform Script Parser & Isolated Lifecycle Gate

## When to Use

When shipping platform install/control scripts (`install.sh`, `install-win.ps1`, `prismctl`, `uninstall-win.ps1`) developed primarily on one OS (e.g., macOS) and deployed to Linux/Windows. Regex lint checks routinely miss real host parser failures (such as PowerShell function order bindings or PS 5.1 syntax incompatibilities) and broken uninstall paths.

## Enforced Invariants

1. **Real Host Parser Gate**: run `sh -n` / `bash -n` / `zsh -n` and on Windows (or wherever `pwsh` is installed) run `[System.Management.Automation.Language.Parser]::ParseFile(...)` instead of regex approximations.
2. **CLI Flag Parity**: every `--flag` documented in user/agent installation docs must be explicitly supported in the script's CLI parser.
3. **Isolated Behavior Cycle**: execute `install -> reinstall -> uninstall -> --purge` inside a temporary directory with supervisor registration disabled (`SKIP_SUPERVISOR=1`) to verify config preservation and full cleanup without touching the host OS.

## How to Verify (Red / Break Check)

- Reference a documented CLI flag `--json` in docs without declaring it in the script -> doc/CLI parity check fails.
- Put invalid shell syntax in `.sh` -> `sh -n` gate fails.
