/**
 * Normalises a PostgreSQL URL for the node-postgres runtime driver.
 *
 * Hosted providers such as Neon hand out `?sslmode=require`. node-postgres 8.x already treats
 * that as `verify-full` (certificate + host verification) but logs a security warning on every
 * start because the meaning changes in pg 9. Requesting `verify-full` explicitly keeps the strong
 * behaviour and survives that upgrade. `channel_binding` is not read from the URL by node-postgres,
 * so it is removed rather than left looking effective. The original URL is still used by the
 * Prisma CLI for migrations, which expects libpq-style values.
 */
export function runtimeConnectionString(url: string): string {
  if (!/^postgres(ql)?:\/\//.test(url)) return url;
  try {
    const u = new URL(url);
    if (u.searchParams.get("sslmode") === "require") u.searchParams.set("sslmode", "verify-full");
    u.searchParams.delete("channel_binding");
    return u.toString();
  } catch {
    return url;
  }
}
