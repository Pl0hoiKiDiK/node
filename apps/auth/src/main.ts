import { AuthService } from "./auth-service";
import { createApp } from "./app";
import { loadConfig } from "./config";
import { RedisAuthRepository } from "./redis-auth-repository";
import { UserRepository } from "./user-repository";

async function main(): Promise<void> {
  const config = loadConfig();
  const users = new UserRepository(config);
  const sessions = new RedisAuthRepository(config);
  await users.pool.query("SELECT 1");
  await sessions.redis.ping();
  const service = new AuthService(config, users, sessions);
  const app = createApp(service);
  const server = app.listen(config.port, () => {
    console.log(`Auth service listening on port ${config.port}`);
  });

  async function shutdown(): Promise<void> {
    server.close();
    await Promise.all([users.pool.end(), sessions.redis.quit()]);
  }
  process.once("SIGINT", () => void shutdown());
  process.once("SIGTERM", () => void shutdown());
}

void main().catch((error: unknown) => {
  console.error("Auth service failed to start:", error);
  process.exitCode = 1;
});
