# LabCore

An open-source, web-based management system for medical laboratories, built with Next.js and Supabase. One installation can serve multiple labs, with each lab’s data kept separate.

> **Status:** Under active development. Please review security and test thoroughly before using it with real patient data.

## Features

- Multi-lab support with separate data per lab
- Secure sign-in and role-based access
- Per-page and per-module permissions
- Patient registration and records
- Test billing with search, department filters and cart
- Dashboard and analytics
- Receipt templates
- Lab branding (name, logo, address, phone)

## User Roles

| Role | Access |
|---|---|
| Developer (Super Admin) | Creates labs and manages lab identity |
| Lab Admin | Manages one lab and its staff |
| Staff / Doctors | Only the pages granted to them |
| Patients *(planned)* | Their own information and published reports |

## Tech Stack

- [Next.js](https://nextjs.org/) (App Router)
- [Supabase](https://supabase.com/) (database and authentication)

## Getting Started

### Prerequisites

- Node.js (current LTS) and npm
- A Supabase project

### Installation

```bash
git clone https://github.com/YOUR-USERNAME/YOUR-REPO.git
cd YOUR-REPO
npm install
```

### Environment Variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

Never commit this file. The service role key must stay on the server.

### Database Setup

Run the SQL migrations from this repository in your Supabase project, and make sure Row Level Security (RLS) is enabled on all tables.

### Run Locally

```bash
npm run dev
```

Open http://localhost:3000.

## Contributing

Contributions are welcome.

1. Fork the repository
2. Create a branch: `git checkout -b feature/your-feature`
3. Commit your changes
4. Open a pull request

Found a bug or have an idea? Open an issue.

## Security

Please report vulnerabilities privately to the maintainer rather than in a public issue. Never upload real patient data to issues, screenshots or commits.

## License

Released under the MIT License. See [LICENSE](LICENSE).

## Author

**Bilal Ahmad**
