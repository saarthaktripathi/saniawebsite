/** Refuses to continue when pointed at production (used before destructive DB commands). */
import "dotenv/config";

const url = process.env.DATABASE_URL ?? "";
if (process.env.NODE_ENV === "production" || process.env.RELEASE_STAGE === "production" || !/localhost|127\.0\.0\.1/.test(url)) {
  console.error("Refusing to run: this command is for local databases only.");
  process.exit(1);
}
