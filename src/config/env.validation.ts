import * as Joi from 'joi';

const COOKIE_DOMAIN_PATTERN = /^\.?[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$/;

export const envValidationSchema = Joi.object({
  // --- App
  NODE_ENV: Joi.string()
    .valid('development', 'test', 'staging', 'production')
    .required(),
  PORT: Joi.number().integer().min(1).max(65535).default(4000),
  LOG_LEVEL: Joi.string()
    .valid('fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent')
    .default('info'),

  // --- URLs / Origins
  ALLOWED_ORIGINS: Joi.string()
    .required()
    .custom((value, helpers) => {
      const urls = value.split(',').map((s: string) => s.trim()).filter(Boolean);
      for (const url of urls) {
        if (Joi.string().uri().validate(url).error) {
          return helpers.error('any.invalid');
        }
      }
      return value;
    }, 'comma-separated URIs'),
  API_URL: Joi.string().uri().allow('', null).optional(),

  // --- Request / Limits
  BODY_JSON_LIMIT: Joi.string().default('64kb'),
  BODY_URLENCODED_LIMIT: Joi.string().default('16kb'),

  // --- Swagger
  SWAGGER_ENABLED: Joi.string().valid('true', 'false').default('true'),
  SWAGGER_PATH: Joi.string().trim().default('docs'),

  // --- Rate Limit
  THROTTLE_LIMIT: Joi.number().integer().min(1).default(120),
  THROTTLE_TTL_SECONDS: Joi.number().integer().min(1).default(60),
  THROTTLE_BLOCK_DURATION_SECONDS: Joi.number().integer().min(1).default(60),

  // --- Cookies
  COOKIE_DOMAIN: Joi.string()
    .allow('', null)
    .default(null)
    .when('NODE_ENV', {
      is: 'production',
      then: Joi.string().pattern(COOKIE_DOMAIN_PATTERN).required(),
    }),
  COOKIE_SECURE: Joi.string()
    .valid('true', 'false')
    .default('false')
    .when('NODE_ENV', {
      is: 'production',
      then: Joi.string().valid('true').required(),
    }),
  COOKIE_SAMESITE: Joi.string()
    .valid('lax', 'strict', 'none')
    .allow('', null)
    .when('NODE_ENV', {
      is: 'production',
      then: Joi.string().valid('none').required(),
    }),

  // --- Database
  MONGO_URI: Joi.string().uri().required(),

  // --- Redis
  REDIS_URL: Joi.string().uri().required(),
  CACHE_TTL: Joi.number().integer().min(1).default(60),

  // --- Mail
  SENDGRID_API_KEY: Joi.string().required(),
  MAIL_FROM: Joi.string().email().required(),
  MAIL_LOGO_URL: Joi.string().uri().allow('', null).optional(),

  // --- JWT / Auth
  JWT_ACCESS_EXPIRES: Joi.string().default('15m'),
  JWT_REFRESH_COOKIE_DAYS: Joi.number().integer().min(1).max(60).default(7),
}).unknown(true);
