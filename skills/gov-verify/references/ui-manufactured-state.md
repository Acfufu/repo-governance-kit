# Three-Part Manufactured-State Verification Rule

Use whenever tests manufacture a synthetic environment or UI state (theme flip, narrow container, overflow, fault injection, reduced motion) before asserting behavior.

1. **True Source**:
   - Derive parameters (CSS tokens, breakpoints, emulated media) from the system under test itself rather than guessing or hardcoding colors/classes.
2. **True Landing & Attribution**:
   - Measure observable state **before and after** manufacturing (`getComputedStyle`, bounding boxes, DOM attributes, viewport-only screenshot digests) and assert real displacement.
   - **No-op faithfulness check**: Applying the extracted baseline tokens back onto the baseline state must produce zero computed-style delta (catches empty-map false greens).
   - **Never substitute another element's pixels/signal** (e.g., if a cross-origin iframe cannot be screenshotted via CDP, assert computed styles inside the guest frame and label screenshots informational only).
   - **Snapshot baseline before action**: For restore/undo assertions, capture the **as-found baseline before the action** and read back live state after teardown — never compare a restored state against a snapshot taken *after* restoration.
   - **Headless caveats**: Avoid `captureBeyondViewport: true` combined with `setDeviceMetricsOverride` (can return stale identical bitmaps — use `scrollIntoView` + viewport clip). Pair `requestAnimationFrame` waits with `setTimeout` fallbacks because headless/occluded windows starve `BeginFrame`.
3. **Explicit `not evaluated` / Structural `SKIP`**:
   - If the manufactured state fails to land, output `not evaluated — state never manufactured` (never fall back to the previous state).
   - If a live precondition is missing (e.g., optional UI panel not open), gate on a **structural DOM anchor** (`SKIP (declared): <anchor absent>`) rather than catching an error from your own action.
