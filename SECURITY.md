# Security Policy

## Reporting a Vulnerability

Please report security issues privately via GitHub Security Advisories rather than public Issues.

## Security Model

- `core/` scripts run strictly locally using Node.js >= 20 standard library with zero external network requests.
- `pr-triage.yml` uses `pull_request_target` without `actions/checkout` or `${{ ... }}` interpolation of untrusted PR strings.
- `bootstrap.mjs` merges existing files non-destructively via `GOV:START`..`GOV:END` markers and never transmits secrets.
