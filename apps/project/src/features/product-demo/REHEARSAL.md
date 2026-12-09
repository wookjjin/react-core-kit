# Rehearsal: RolePermissionDemo

- **Gold**: `examples/table-edit` (Pinned, bottom-bleed window framing + single accent wash on edited cell + delayed `Roll` summary count; adapted to Core Console's team member role change & pill filter flow with `@repo/core/ui` `Badge`)
- **Beats**:
  1. Opening calm frame (4 members: 김서연/관리자, 이도현/매니저, 박지우/일반 멤버, 정하늘/일반 멤버)
  2. `open-role`: cursor moves to 박지우's role trigger and opens the role menu
  3. `select-role`: cursor picks `매니저`, closes menu, washes cell, and rolls summary `매니저 1명` → `매니저 2명`
  4. `filter`: cursor opens header `역할: 전체` pill filter, picks `매니저`, collapses non-manager rows (`김서연`, `정하늘`), and rolls summary `표시 4명` → `표시 2명`
- **Layouts & Looks**:
  - Wide: `660×400` (`Window` `584px`, top `28px`)
  - Compact: `358×400` (`below: 560`, `Window` `326px`, email subtitle hidden so columns stay single-line)
  - Themes: Light & Dark (`theme="light" | "dark"` with matching `--core-*` badge tokens)
- **Verified**:
  - Live browser verification on `http://localhost:3100/demo` across `1280×800` (Light, Dark, Replay, all 3 beats) and `390×844` (`compact` layout, zero clipping).
- **Not checked**:
  - Standalone `scripts/film.mjs --gate` CLI run.
