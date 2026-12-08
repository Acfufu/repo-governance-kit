# Recipe 03 — Symmetric Resource Cleanup Closure

## When to Use

Whenever an extension, plugin, DOM injector, or worker maintains **two separate teardown paths** (for example: an in-process hot-reload sweep and an external unmount/uninstall snippet). Adding a new mount ID, global attribute, or observer in one path while forgetting the other causes stale UI overlap or leaked state across upgrades.

## Enforced Invariants

1. **Producer Coverage**: every ID/token registered in the runtime code is explicitly handled by **both** teardown paths.
2. **Strict Symmetry**: `set(TeardownA) === set(TeardownB)` so neither cleanup list drifts ahead of the other.

## How to Verify (Red / Break Check)

- Register a new DOM ID `plugin-toast` in runtime code without adding it to Teardown A -> coverage fails.
- Add it to Teardown A only and omit Teardown B -> symmetry check fails.
