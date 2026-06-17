// src/app.module.ts

// ─── Core NestJS & Config ──────────────────────────────────────────────────────
import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import crypto from 'crypto';

const envFilePaths = [
  process.env.ENV_FILE,
  `.env.${process.env.NODE_ENV || 'development'}`,
  '.env',
].filter((value): value is string => !!value);

// ─── Validation & Environment ──────────────────────────────────────────────────
import { envValidationSchema } from './config/env.validation';

// ─── Database & Redis ─────────────────────────────────────────────────────────
import { MongooseModule } from '@nestjs/mongoose';
import { redisStore } from 'cache-manager-ioredis-yet';

// ─── Security & Throttling ─────────────────────────────────────────────────────
import { ThrottlerModule, ThrottlerGuard, seconds } from '@nestjs/throttler';
import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';
import { JwtAuthGuard } from './common/guard/jwt-auth.guard';
import { CsrfOriginGuard } from './common/guard/csrf-origin.guard';

// ─── Logger ───────────────────────────────────────────────────────────────────
import { LoggerModule } from 'nestjs-pino';

// ─── Feature Modules ──────────────────────────────────────────────────────────

// ─── Middleware ───────────────────────────────────────────────────────────────
import { ScheduleModule } from '@nestjs/schedule';
import { RedisModule } from './modules/redis/redis.module';
import { HealthService } from './modules/health/health.service';
import { AppController } from './app.controller';
import { PathMetaInterceptor } from './common/http/path-meta.interceptor';


@Module({
  imports: [
    // ─── Global Config ────────────────────────────────────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: envFilePaths,
      ignoreEnvFile: false,
      expandVariables: true,
      cache: true,
      validationSchema: envValidationSchema,
      validationOptions: {
        abortEarly: false,
        allowUnknown: true,
        stripUnknown: false,
      },
    }),

    // ─── Caching (Redis) ───────────────────────────────────────────────────────
    CacheModule.registerAsync({
      isGlobal: true,
      inject: [ConfigService],
      useFactory: async (config: ConfigService) => {
        const url = config.get<string>('REDIS_URL');
        if (!url) throw new Error('REDIS_URL is missing');

        return {
          store: await redisStore({ url }),
          ttl: config.get<number>('CACHE_TTL', 60), // seconds
        };
      },
    }),

    // ─── Logging (Pino) ───────────────────────────────────────────────────────
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (cfg: ConfigService) => {
        const isDev = cfg.get('NODE_ENV') !== 'production';

        return {
          pinoHttp: {
            level: cfg.get<string>('LOG_LEVEL') ?? (isDev ? 'debug' : 'info'),
            transport: isDev
              ? {
                  target: 'pino-pretty',
                  options: {
                    singleLine: true,
                    translateTime: 'SYS:standard',
                    messageKey: 'msg',
                  },
                }
              : undefined,

            genReqId: (req) =>
              (req.headers['x-request-id'] as string) || crypto.randomUUID(),

            customProps: (req) => ({
              reqId: (req as any).id,
              userId:
                (req as any)?.user?.userId ?? (req as any)?.user?.id ?? null,
              userRole: (req as any)?.user?.role ?? null,
            }),

            customLogLevel: (_req, res, err) => {
              if (err || res.statusCode >= 500) return 'error';
              if (res.statusCode >= 400) return 'warn';
              return 'info';
            },

            autoLogging: {
              ignore: (req) =>
                req.url === '/health' ||
                req.url?.startsWith('/_next') ||
                req.method === 'OPTIONS',
            },

            redact: {
              paths: [
                'req.headers.authorization',
                'req.headers.cookie',
                'req.body.password',
                'req.body.*.password',
              ],
              censor: '[REDACTED]',
            },
          },
        };
      },
    }),

    // ─── Database (MongoDB) ───────────────────────────────────────────────────
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (cs: ConfigService) => ({
        uri: cs.get<string>('MONGO_URI'),
      }),
    }),

    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const redisUrl = config.get<string>('REDIS_URL');
        if (!redisUrl) {
          throw new Error('REDIS_URL is missing');
        }

        return {
          throttlers: [
            {
              name: 'default',
              ttl: seconds(config.get<number>('THROTTLE_TTL_SECONDS', 60)),
              limit: config.get<number>('THROTTLE_LIMIT', 120),
              blockDuration: seconds(
                config.get<number>('THROTTLE_BLOCK_DURATION_SECONDS', 60),
              ),
            },
          ],
          storage: new ThrottlerStorageRedisService(redisUrl),
          errorMessage: 'Too many requests, please try again later.',
        };
      },
    }),

    ScheduleModule.forRoot(),
    // ─── Feature Modules ──────────────────────────────────────────────────────
    RedisModule,
  ],

  controllers: [AppController],

  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: CsrfOriginGuard },
    { provide: APP_INTERCEPTOR, useClass: PathMetaInterceptor },
    // { provide: APP_GUARD, useClass: CsrfGuard },
    HealthService,
  ],
})
export class AppModule {}
