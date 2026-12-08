# Recipe 01 — Generated Artifact Freshness & Modularity Ratchet

## When to Use

When your repository commits a generated build artifact (e.g. concatenated bundle, SDK output, generated types) alongside modular source files, and both humans and AI agents risk:
- hand-editing the generated artifact directly,
- adding an unreferenced orphan module on disk without registering it in the build manifest, or
- growing a single module file into an unmaintainable monolith.

## Enforced Invariants

1. **Manifest == Disk Set**: source directory files match the ordered manifest array 1:1 (no orphans, no missing files, no duplicates).
2. **Seam Safety**: every source module ends with `\n` so concatenation never glues adjacent lines together.
3. **Byte-Identical Freshness**: committed artifact bytes equal fresh build output (`build --check` pattern).
4. **Module Line-Cap Ratchet**: no single source module exceeds `maxModuleLines` (e.g., 1,200 lines).

## How to Verify (Red / Break Check)

- Append a single space to the generated bundle without touching source files -> freshness check must FAIL.
- Drop a dummy `orphan.js` into `src/` without registering it -> manifest check must FAIL.
