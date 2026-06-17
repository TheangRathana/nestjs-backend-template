import { Inject, Injectable, OnModuleDestroy } from "@nestjs/common";
import type Redis from "ioredis";
import { REDIS_CLIENT } from "./redis.constants";

@Injectable()
export class RedisService implements OnModuleDestroy {
  constructor(@Inject(REDIS_CLIENT) private readonly client: Redis) {}

  // basic helpers
  get(key: string) {
    return this.client.get(key);
  }

  set(key: string, value: string, ttlSeconds?: number) {
    if (ttlSeconds && ttlSeconds > 0) {
      return this.client.set(key, value, "EX", ttlSeconds);
    }
    return this.client.set(key, value);
  }

  /**
   * Set if not exists with expiry (used for simple locks)
   */
  async setNX(key: string, value: string, ttlSeconds: number) {
    const res = await this.client.set(key, value, "EX", ttlSeconds, "NX");
    return res === "OK";
  }

  del(key: string) {
    return this.client.del(key);
  }

  // for advanced use when needed
  raw() {
    return this.client;
  }

  async onModuleDestroy() {
    if (this.client.status === "end") {
      return;
    }

    await this.client.quit();
  }
}
