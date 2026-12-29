import { randomBytes } from "node:crypto";
import { writeFileSync, existsSync } from "node:fs";
if (!existsSync(".env.demo")) {
  const secret = () => randomBytes(24).toString("hex");
  const key = randomBytes(32)
    .toString("base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_");
  writeFileSync(
    ".env.demo",
    `DEMO_MODE=true
POSTGRES_PASSWORD=${secret()}
APP_DB_PASSWORD=${secret()}
DATA_KEY=${key}
`,
    { mode: 0o600, flag: "wx" },
  );
  console.log("Created .env.demo. Keep the file with this database.");
} else console.log("Reusing .env.demo.");
