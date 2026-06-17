import { ExecutionContext } from '@nestjs/common';
import { of } from 'rxjs';
import { PathMetaInterceptor } from './path-meta.interceptor';

describe('PathMetaInterceptor', () => {
  it('adds path and timestamp to successful object responses', (done) => {
    const interceptor = new PathMetaInterceptor();
    const context = {
      switchToHttp: () => ({
        getRequest: () => ({
          originalUrl: '/memberships/me',
        }),
      }),
    } as ExecutionContext;

    interceptor
      .intercept(context, {
        handle: () =>
          of({
            success: true,
            data: {
              status: 'MEMBER',
            },
          }),
      })
      .subscribe((value) => {
        expect(value).toEqual({
          success: true,
          data: {
            status: 'MEMBER',
          },
          meta: {
            path: '/memberships/me',
            timestamp: expect.stringMatching(
              /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+07:00$/,
            ),
          },
        });
        done();
      });
  });
});
