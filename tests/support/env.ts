/**
 * Integration tests run against TEST_DATABASE_URL only — never the development or a real database.
 */
import "dotenv/config";

const testUrl = process.env.TEST_DATABASE_URL;
if (!testUrl || !/sania_test/.test(testUrl)) throw new Error("TEST_DATABASE_URL must point at a sania_test database.");
process.env.DATABASE_URL = testUrl;
process.env.SITE_URL = "http://localhost:3000";
process.env.EMAIL_PROVIDER = "none";
process.env.OPS_ALERT_EMAIL = "ops@example.test";
process.env.TRUST_PROXY = "true";
process.env.HASH_PEPPER ??= "test-pepper-test-pepper-test-pepper";
process.env.BETTER_AUTH_SECRET ??= "test-secret-test-secret-test-secret-test";
