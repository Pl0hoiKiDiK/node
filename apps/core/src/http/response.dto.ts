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

  @ApiProperty({ type: () => [AssetResponseDto] })
  assets!: AssetResponseDto[];
}

export class AssetResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  fileName!: string;

  @ApiProperty()
  fileType!: string;

  @ApiProperty()
  fileSize!: number;

  @ApiProperty()
  orderIndex!: number;

  @ApiProperty({ example: '/assets/00000000-0000-4000-8000-000000000000/file' })
  url!: string;
}

export class PostPageResponseDto {
  @ApiProperty({ type: () => [PostResponseDto] })
  items!: PostResponseDto[];

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  total!: number;
}
