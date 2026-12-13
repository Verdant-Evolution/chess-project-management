import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const file = ".env.development.local";
if (!existsSync(file)) {
  const secret = () => randomBytes(32).toString("hex");
  const password = secret();
  writeFileSync(
    file,
    [
      "MONGO_ROOT_PASSWORD=" + secret(),
      "MONGO_APP_PASSWORD=" + password,
      "MONGO_REPLICA_KEY=" + secret(),
      "MONGODB_URI=mongodb://portal:" +
        password +
        "@127.0.0.1:27028/chess_portal?authSource=chess_portal&directConnection=true&replicaSet=portal",
      "",
    ].join("\n"),
    { mode: 0o600, flag: "wx" },
  );
}
const result = spawnSync(
  "docker",
  [
    "compose",
    "--env-file",
    file,
    "-f",
    "compose.local.yaml",
    "up",
    "-d",
    "--wait",
  ],
  { stdio: "inherit" },
);
if (result.error) console.error(result.error.message);
process.exitCode = result.status ?? 1;
