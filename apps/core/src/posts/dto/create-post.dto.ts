import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
} from 'class-validator';

export class CreatePostDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  profileId!: string;

  @ApiProperty({ example: 'Hello, Innogram!', maxLength: 5000 })
  @IsString()
  @Length(1, 5000)
  @Matches(/\S/, { message: 'content must contain text' })
  content!: string;

  @ApiPropertyOptional({ type: [String], maxItems: 10, format: 'uuid' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ArrayUnique()
  @IsUUID('4', { each: true })
  assetIds?: string[];
}
