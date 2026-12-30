import "server-only";

type DatabaseError = {
  code?: string;
  message?: string;
};

const migrationErrorCodes = new Set([
  "42P01", "42703", "42883", "42501", "PGRST202", "PGRST204", "PGRST205",
]);

export function getDatabaseSetupMessage(error: DatabaseError): string | null {
  if (!error.code || !migrationErrorCodes.has(error.code)) return null;

  if (error.code === "42501") {
    return "Database access was denied. Check that this account has an active lab membership, a grant for this page, and the required role permissions. The database objects may already exist, so do not rerun every migration without checking.";
  }

  return "A required LabCore database migration is not installed. Apply the migrations in order from docs/DATABASE.md.";
}
