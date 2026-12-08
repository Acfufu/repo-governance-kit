# AGENT-INSTALL.md — AI Assistant Installation Contract ({{PROJECT_NAME}})

> This file is the single authoritative contract when an AI assistant installs or verifies `{{PROJECT_NAME}}` on a user's machine.

## 0. Role & Boundaries

- Act strictly on the user's behalf. Print every shell command before executing it; stop and hand off if elevated privileges or interactive confirmation are required.

## 1. Hard Prohibitions

1. **Never bypass checksum verification** (`SHA256SUMS` mismatch = immediate abort).
2. **Never execute irreversible activation, destructive cleanup, or force-kill commands** (`kill -9`, `taskkill /F`, etc.) without explicit user execution.
3. **Never modify unrelated host files or push/tag releases** during user installation.

## 2. Verification & Handover

- Acceptance command: run the read-only health/doctor command and report both `Ran:` and `Not run:` alongside the raw verification output.
