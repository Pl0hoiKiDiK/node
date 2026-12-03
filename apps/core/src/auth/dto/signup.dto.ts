import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEmail,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class SignUpDto {
  @ApiProperty({ example: 'alex@example.com' })
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiProperty({ example: 'alex_01' })
  @Matches(/^[A-Za-z0-9_]{3,50}$/)
  username!: string;

  @ApiProperty({ example: 'Alex Smith' })
  @IsString()
  @Length(1, 100)
  displayName!: string;

  @ApiProperty({ example: '2000-01-01', format: 'date' })
  @IsDateString()
  @Length(10, 10)
  birthday!: string;

  @ApiPropertyOptional({ format: 'uri' })
  @IsOptional()
  @IsUrl()
  @MaxLength(500)
  avatarUrl?: string;
}
