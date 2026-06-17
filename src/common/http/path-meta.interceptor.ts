// src/common/http/path-meta.interceptor.ts
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable()
export class PathMetaInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const path = req?.originalUrl ?? req?.url;
    const timestampFormatter = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Asia/Phnom_Penh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    // Cambodia is UTC+7 year‑round; append offset for clarity.
    const timestamp = `${timestampFormatter.format(new Date()).replace(' ', 'T')}+07:00`;

    return next.handle().pipe(
      map((data) => {
        if (data && typeof data === 'object' && !Array.isArray(data)) {
          const meta = {
            ...(data.meta ?? {}),
            path,
            timestamp,
          };
          return { ...data, meta };
        }
        return data;
      }),
    );
  }
}
