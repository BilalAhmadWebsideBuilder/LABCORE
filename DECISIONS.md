# LabCore Architectural & Implementation Decisions

- 2026-11-30: Retained existing animated LabCore SVG brand component (`src/components/brand/Logo.tsx`) without altering the SVG artwork; added support for platform vs tenant logo fallback.
- 2026-11-30: Synchronized prototype from `docs/labcore versio v3.html` to `parity/labcore-workspace-v3.html` as the exact visual, structural, and behavioral specification.
- 2026-11-30: Adopted prototype CSS variables (`--bg`, `--card`, `--ink`, `--mut`, `--line`, `--pri`, `--pt`, `--side`, `--soft`, `--warn`, `--bad`, etc.) and exact emoji iconography across all navigation, header, stat, and action elements.
- 2026-11-30: Implemented text zoom persistence via `html.lg` and `zoom: 1.15` on `body` as specified in the prototype.
- 2026-11-30: Created mock/fallback handler for estimated profit RPC (`get_lab_estimated_profit`) to render clean setup state if migration is not applied in production, following Rule 7.
- 2026-11-30: Consolidated shell navigation so all role views render within the responsive `WorkspaceShell` matching the prototype's unified layout.
- Repair follow-up: Kept the existing `create_lab_invoice` RPC as the billing authority rather than treating the supplied SQL sketch as deployable. It validates discount permissions and derives prices from active database services, but its current schema/API disallows quantities and the existing new-patient action commits registration separately. Implementing the requested atomic flow requires a reviewed migration and database testing; neither was available in this pass.
- Repair follow-up: Removed the billing UI's incorrect display of the service modality (`service_type`, e.g. `laboratory`) as a specimen type and stopped substituting a made-up four-hour turnaround. The schema currently has no dedicated specimen-type column, so the UI must not imply unknown catalog data is authoritative.
