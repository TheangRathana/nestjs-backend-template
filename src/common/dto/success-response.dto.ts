import { ApiHideProperty, ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SuccessMetaDto {
  @ApiProperty({
    example: '/memberships/me',
    description: 'Resolved request path for the successful response.',
  })
  path: string;

  @ApiProperty({
    example: '2026-04-08T12:12:16+07:00',
    description: 'Response timestamp in Asia/Phnom_Penh offset format.',
  })
  timestamp: string;
}

export class EmptySuccessResponseDto {
  @ApiProperty({
    example: true,
    description: 'Always true for successful responses',
  })
  success: true;

  @ApiProperty({
    example: null,
    type: Object,
    nullable: true,
    description: 'Empty success payload',
  })
  data: null;

  @ApiProperty({
    type: () => SuccessMetaDto,
    description: 'Success response metadata added by the global interceptor.',
  })
  meta: SuccessMetaDto;
}

export class MessageSuccessResponseDto {
  @ApiProperty({
    example: true,
    description: 'Always true for successful responses',
  })
  success: true;

  @ApiProperty({
    example: 'Request completed successfully.',
    description: 'Human-readable success message',
  })
  message: string;

  @ApiProperty({
    example: null,
    type: Object,
    nullable: true,
    description: 'Empty success payload',
  })
  data: null;

  @ApiProperty({
    type: () => SuccessMetaDto,
    description: 'Success response metadata added by the global interceptor.',
  })
  meta: SuccessMetaDto;
}

export class SuccessEnvelopeDto<TData> {
  @ApiProperty({
    example: true,
    description: 'Always true for successful responses',
  })
  success: true;

  @ApiPropertyOptional({
    example: 'Request completed successfully.',
    description: 'Optional success message',
  })
  message?: string;

  @ApiHideProperty()
  data: TData;

  @ApiProperty({
    type: () => SuccessMetaDto,
    description: 'Success response metadata added by the global interceptor.',
  })
  meta: SuccessMetaDto;
}
