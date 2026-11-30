# LabCore Architectural & Implementation Decisions

- 2026-11-30: Retained existing animated LabCore SVG brand component (`src/components/brand/Logo.tsx`) without altering the SVG artwork; added support for platform vs tenant logo fallback.
- 2026-11-30: Synchronized prototype from `docs/labcore versio v3.html` to `parity/labcore-workspace-v3.html` as the exact visual, structural, and behavioral specification.
- 2026-11-30: Adopted prototype CSS variables (`--bg`, `--card`, `--ink`, `--mut`, `--line`, `--pri`, `--pt`, `--side`, `--soft`, `--warn`, `--bad`, etc.) and exact emoji iconography across all navigation, header, stat, and action elements.
- 2026-11-30: Implemented text zoom persistence via `html.lg` and `zoom: 1.15` on `body` as specified in the prototype.
- 2026-11-30: Created mock/fallback handler for estimated profit RPC (`get_lab_estimated_profit`) to render clean setup state if migration is not applied in production, following Rule 7.
- 2026-11-30: Consolidated shell navigation so all role views render within the responsive `WorkspaceShell` matching the prototype's unified layout.
