# Recipe 04 — Code-to-Security-Doc Disclosure Inventory Sync

## When to Use

When your application stores client-side keys (`localStorage`, cookies), reads environment variables, or calls external network hosts that must be **truthfully disclosed** in `SECURITY.md` and `README.md`. Manually maintained lists inevitably drift from the actual source code.

## Enforced Invariants

1. **Extractor Self-Test**: verify the static extractor catches direct literals, identifier-backed variables, and prefix-matched keys while ignoring comments.
2. **Exact Inventory Closure (`found === disclosed ∪ allowlist`)**: any undisclosed key added to source fails CI; stale allowlist entries also fail so lists stay pruned.
3. **Documentation Presence**: every key in `disclosedKeys` appears verbatim in `SECURITY.md` (and any listed public docs).

## How to Verify (Red / Break Check)

- Add a new key `app-secret-cache` to code without adding it to `disclosedKeys` or `allowlist` -> inventory check fails.
- Remove a key name from `SECURITY.md` -> doc sync check fails.
