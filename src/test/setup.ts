// Service tests run against a real Postgres when TEST_DATABASE_URL is set, and are skipped if not.
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://unused";
process.env.APP_SECRET = "test-secret-test-secret-test-secret-00";
process.env.PI_MODE = "practice";
