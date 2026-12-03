import { ApiProperty } from '@nestjs/swagger';

class IdTimestampsResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: Date;
}

export class UserResponseDto extends IdTimestampsResponseDto {
  @ApiProperty({ example: 'User' })
  role!: string;

  @ApiProperty()
  disabled!: boolean;

  @ApiProperty({ type: String, nullable: true, format: 'uuid' })
  createdById!: string | null;

  @ApiProperty({ type: String, nullable: true, format: 'uuid' })
  updatedById!: string | null;
}

class AuditedResponseDto extends IdTimestampsResponseDto {
  @ApiProperty({ format: 'uuid' })
  createdById!: string;

  @ApiProperty({ type: String, nullable: true, format: 'uuid' })
  updatedById!: string | null;
}

export class ProfileResponseDto extends AuditedResponseDto {
  @ApiProperty({ format: 'uuid' })
  userId!: string;

  @ApiProperty()
  username!: string;

  @ApiProperty()
  displayName!: string;

  @ApiProperty({ format: 'date' })
  birthday!: string;

  @ApiProperty({ type: String, nullable: true })
  bio!: string | null;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl!: string | null;

  @ApiProperty()
  isPublic!: boolean;

  @ApiProperty()
  deleted!: boolean;
}

export class PostResponseDto extends AuditedResponseDto {
  @ApiProperty({ format: 'uuid' })
  profileId!: string;

  @ApiProperty()
  content!: string;

  @ApiProperty()
  isArchived!: boolean;
}
