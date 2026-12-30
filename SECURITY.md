# Security

LabCore handles workflows that may involve sensitive health information. Do not use real patient data in development, tests, screenshots, issues, or pull requests.

## Reporting a vulnerability

Please do not report exploitable vulnerabilities in a public issue. Use GitHub's private vulnerability reporting or private security-advisory feature for this repository when available. Include a concise description, impact, affected versions or paths, and safe reproduction details. Do not include real patient information or working credentials in the report.

If private reporting is unavailable, contact the repository maintainer privately through GitHub and request a secure reporting channel.

## Credential handling

- Keep local credentials in ignored `.env.local` files and deployment credentials in the hosting provider's secret store.
- Never commit, publish, or include credentials in logs, screenshots, or issue reports.
- Keep `SUPABASE_SERVICE_ROLE_KEY` server-side; never expose it through a `NEXT_PUBLIC_*` variable or browser code.
- If a credential is exposed, revoke or rotate it immediately and remove it from any affected systems.

## Scope and deployment

This repository is not a declaration of clinical, privacy, or regulatory compliance. Before production use, independently review the deployment, access controls, retention policy, backups, and applicable legal and clinical requirements.
