# Stageshow Rehearsal: `RolePermissionDemo`

Gold references: `table-edit` (in-place table cell update + `play="once"`), `static-card` (Hero window + straddling right-margin satellite card + bottom filler bleed), `share` (anchored Popover + Menu + `Collapse reveal="drop"`).

What changed:
- Expanded wide stage to `960×460` (`compact={{ below: 640, width: 358, height: 336 }}`) with uniform `32px` left/top/right gutters and removed double-box host padding/radius (`ProductDemoView.module.css`).
- Added `@repo/core/ui` `Avatar` per member row, `Bar` placeholder filler rows (`data-crop`) bleeding past the bottom edge on every frame, and a `권한 요약` satellite card straddling the right window margin with `Roll` count and `Collapse` audit entry.
- Set `min-height` on `.ac-body` (`460px` wide / `350px` compact) so Beat 3 row collapse keeps bottom filler bleed consistent without empty pane gaps, and removed chevron rotation to eliminate bounding-box frame jumps.

Beats:
1. `open-role` — pointer clicks `박지우` role trigger (`x: 0.82, y: 0.52`), opens role menu popover.
2. `select-role` — pointer picks `매니저`, washes row, rolls summary & satellite counts (`1 -> 2`), drops `박지우 · 매니저 승격` into satellite card.
3. `filter` — pointer opens header pill filter, picks `매니저`, collapses non-manager rows while keeping filler bleed, moves cursor to rest (~8.4s `play="once"`).

Captured:
- Wide (`1280px`, `http://127.0.0.1:3101/demo`, `every=600ms`, `count=14`)
- Mobile (`390px`, `http://127.0.0.1:3101/demo`, `every=600ms`, `count=14`)
- Reduced-motion poster still (`1280px`, `--reduced --still`, 1 frame complete)

Gate:
- Wide loop (`1280px`): `rehearsal passed (necessary, not sufficient: references/verify.md and the fresh eye in review.md still stand)`
- Mobile loop (`390px`): `rehearsal passed (necessary, not sufficient: references/verify.md and the fresh eye in review.md still stand)`
- Reduced-motion poster (`1280px`): `film: no-issues-detected; still capture only, motion was not judged` / `rehearsal passed`

Film fixes applied during rehearsal:
- `framing:` window ending 7-10px short at `6.0s..7.8s` + `uneven padding:` on `ac-body` → added `data-crop` and `min-height: 460px` (wide) / `350px` (compact) so filler always bleeds past bottom edge.
- `framing:` compact window narrower than tall (`324×402`) → adjusted compact stage to `358×336` (`326×320` visible window, wider than tall).
- `jump:` `ac-chevron` 3.4px rotation jump → replaced rotation with accent border/fill highlight (`share.css` pattern).
- `steps in its box:` from `Collapse` height animation on sibling rows → expected layout flow from `Collapse` (not a gate failure; verified clean in contact sheets).

Assumptions: `CHROME_PATH` pointed to Playwright's Chrome for Testing binary; standalone production server served `/demo` at `:3101`.
Unresolved: 0 never-intentional gate lines.
Not checked: `--dark` contact sheet loop via `film.mjs --gate` (Dark theme tab rendering & interactivity are verified in Playwright E2E).
