// src/app.controller.ts
import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from './common/decorators/public.decorator';
import { HealthResponseDto } from './modules/health/dto/health-response.dto';
import { HealthReport, HealthService } from './modules/health/health.service';

@ApiTags('app')
@Controller()
export class AppController {
  constructor(private readonly healthService: HealthService) {}

  @SkipThrottle()
  @Public()
  @Get('health')
  @ApiOperation({ summary: 'Application health check' })
  @ApiOkResponse({
    description: 'Application and dependency health are healthy.',
    type: HealthResponseDto,
  })
  @ApiServiceUnavailableResponse({
    description: 'One or more critical dependencies are unhealthy.',
    type: HealthResponseDto,
  })
  async health(): Promise<HealthReport> {
    const result = await this.healthService.fullHealth();

    // If you want load balancers/k8s to treat it as unhealthy:
    if (result.status === 'down') {
      throw new ServiceUnavailableException(result); // 503
    }

    return result; // 200
  }
}
