import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { createBuilder } from "./.modules/aspire.js";

const builder = await createBuilder();

const appHostDirectory = await builder.appHostDirectory.get();
const outlineStorageRoot = path.resolve(appHostDirectory, ".data/outline");
fs.mkdirSync(outlineStorageRoot, { recursive: true });

const postgres = await builder.addPostgres("postgres");
const database = await postgres.addDatabase("outlinedb");
const redis = await builder.addRedis("redis");

const outline = await builder
  .addJavaScriptApp("outline", "..", { runScriptName: "dev:watch" })
  .withYarn()
  .withHttpEndpoint({ port: 3010, targetPort: 3010, env: "PORT", isProxied: false })
  .withExternalHttpEndpoints()
  .withEnvironment("DATABASE_URL", await database.uriExpression.get())
  .withEnvironment("REDIS_URL", await redis.uriExpression.get())
  .withEnvironment("REDIS_COLLABORATION_URL", await redis.uriExpression.get())
  .withEnvironment("FILE_STORAGE", "local")
  .withEnvironment("FILE_STORAGE_LOCAL_ROOT_DIR", outlineStorageRoot)
  .withEnvironment("FORCE_HTTPS", "false")
  .withEnvironment("ENABLE_UPDATES", "false")
  .withEnvironment("PGSSLMODE", "disable")
  .withEnvironment("COREPACK_ENABLE_DOWNLOAD_PROMPT", "0")
  .waitFor(database)
  .waitFor(redis);

const userSecretsManager = await builder.userSecretsManager.get();
await userSecretsManager.getOrSetSecret(outline, "Outline:SecretKey", createHexSecret());
await userSecretsManager.getOrSetSecret(outline, "Outline:UtilsSecret", createHexSecret());

const secretKey = await builder.addParameterFromConfiguration("outline-secret-key", "Outline:SecretKey", { secret: true });
const utilsSecret = await builder.addParameterFromConfiguration("outline-utils-secret", "Outline:UtilsSecret", { secret: true });

await outline.withEnvironment("SECRET_KEY", secretKey);
await outline.withEnvironment("UTILS_SECRET", utilsSecret);

const httpEndpoint = await outline.getEndpoint("http");
await outline.withEnvironment("URL", httpEndpoint);
await outline.withEnvironmentCallback(async (ctx) => {
  const url = await httpEndpoint.url.get();
  await ctx.environmentVariables.set("COLLABORATION_URL", url.replace(/^http/, "ws"));
});

await builder.build().run();

function createHexSecret(): string {
  return randomBytes(32).toString("hex");
}
