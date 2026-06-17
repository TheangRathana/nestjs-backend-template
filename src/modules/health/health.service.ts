// src/health/health.service.ts
import { Injectable, Inject } from '@nestjs/common';
import { Connection } from 'mongoose';
import { InjectConnection } from '@nestjs/mongoose';
import type { Cache } from 'cache-manager';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Redis } from 'ioredis';

export type DepStatus = 'up' | 'down';

export interface DepCheck {
  status: DepStatus;
  latency_ms: number;
  message?: string;
}

export interface HealthReport {
  status: DepStatus;
  uptime: number;
  timestamp: string;
  env: string;
  dependencies: Record<string, DepCheck>;
}

@Injectable()
export class HealthService {
  constructor(
    @InjectConnection() private readonly mongo: Connection,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
    @Inject('REDIS_CLIENT') private readonly redis: Redis, // from your RedisModule
  ) {}

  async fullHealth(): Promise<HealthReport> {
    const deps: Record<string, DepCheck> = {
      mongo: await this.checkMongo(),
      redis: await this.checkRedis(),
      cache: await this.checkCacheRoundTrip(),
    };

    const critical = ['mongo', 'redis'];
    const criticalDown = critical.some((k) => deps[k]?.status === 'down');

    return {
      status: criticalDown ? 'down' : 'up',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      env: process.env.NODE_ENV ?? 'development',
      dependencies: deps,
    };
  }

  private async checkMongo(): Promise<DepCheck> {
    const t0 = Date.now();
    try {
      const state = this.mongo.readyState; // 1 = connected
      if (state !== 1) throw new Error(`mongoose not connected (readyState=${state})`);
      return { status: 'up', latency_ms: Date.now() - t0 };
    } catch (e: any) {
      return { status: 'down', latency_ms: Date.now() - t0, message: e?.message ?? 'mongo error' };
    }
  }

  private async checkRedis(): Promise<DepCheck> {
    const t0 = Date.now();
    try {
      const pong = await this.redis.ping();
      if (pong !== 'PONG') throw new Error(`unexpected redis reply: ${pong}`);
      return { status: 'up', latency_ms: Date.now() - t0 };
    } catch (e: any) {
      return { status: 'down', latency_ms: Date.now() - t0, message: e?.message ?? 'redis error' };
    }
  }

  private async checkCacheRoundTrip(): Promise<DepCheck> {
    const t0 = Date.now();
    const key = `health:${Date.now()}`;
    try {
      await this.cache.set(key, '1', 5);
      const v = await this.cache.get(key);
      if (v !== '1') throw new Error('cache get/set failed');
      return { status: 'up', latency_ms: Date.now() - t0 };
    } catch (e: any) {
      return { status: 'down', latency_ms: Date.now() - t0, message: e?.message ?? 'cache error' };
    }
  }
}
