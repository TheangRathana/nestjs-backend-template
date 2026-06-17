import { getSchemaPath } from '@nestjs/swagger';
import { ErrorResponseDto } from './error-response.dto';

export const createCsrfUnauthorizedResponse = (path: string) => ({
  description: 'Origin is missing or not allowed for cookie-authenticated requests.',
  schema: { $ref: getSchemaPath(ErrorResponseDto) },
  examples: {
    csrfOriginRequired: {
      summary: 'CSRF origin missing',
      value: {
        success: false,
        error: {
          code: 'CSRF_ORIGIN_REQUIRED',
          message: 'Origin or Referer header is required for cookie-authenticated requests',
          type: 'UnauthorizedException',
        },
        meta: {
          statusCode: 401,
          timestamp: '2026-04-02T02:52:48.775Z',
          path,
          requestId: 'ac608c67-4df1-474c-8d1b-96616ae5ff28',
        },
      },
    },
    csrfOriginInvalid: {
      summary: 'CSRF origin invalid',
      value: {
        success: false,
        error: {
          code: 'CSRF_ORIGIN_INVALID',
          message: 'Origin is not allowed for cookie-authenticated requests',
          type: 'UnauthorizedException',
          details:
            'UnauthorizedException: Origin is not allowed for cookie-authenticated requests',
        },
        meta: {
          statusCode: 401,
          timestamp: '2026-04-02T02:52:48.775Z',
          path,
          requestId: 'ac608c67-4df1-474c-8d1b-96616ae5ff28',
        },
      },
    },
  },
});
