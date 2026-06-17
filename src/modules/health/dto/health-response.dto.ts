import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class DependencyHealthDto {
  @ApiProperty({ enum: ['up', 'down'], example: 'up' })
  status: 'up' | 'down';

  @ApiProperty({ example: 12 })
  latency_ms: number;

  @ApiPropertyOptional({ example: 'redis error' })
  message?: string;
}

class HealthDependenciesDto {
  @ApiProperty({ type: () => DependencyHealthDto })
  mongo: DependencyHealthDto;

  @ApiProperty({ type: () => DependencyHealthDto })
  redis: DependencyHealthDto;

  @ApiProperty({ type: () => DependencyHealthDto })
  cache: DependencyHealthDto;
}

export class HealthResponseDto {
  @ApiProperty({ enum: ['up', 'down'], example: 'up' })
  status: 'up' | 'down';

  @ApiProperty({ example: 1234.56 })
  uptime: number;

  @ApiProperty({ example: '2026-03-31T00:00:00.000Z' })
  timestamp: string;

  @ApiProperty({ example: 'development' })
  env: string;

  @ApiProperty({ type: () => HealthDependenciesDto })
  dependencies: HealthDependenciesDto;
}
