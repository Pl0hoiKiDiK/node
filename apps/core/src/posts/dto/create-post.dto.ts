import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, Length } from 'class-validator';

export class CreatePostDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  profileId!: string;

  @ApiProperty({ example: 'Hello, Innogram!', maxLength: 5000 })
  @IsString()
  @Length(1, 5000)
  content!: string;
}
