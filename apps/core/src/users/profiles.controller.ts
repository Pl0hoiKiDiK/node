import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Profile } from '../database/entities/profile.entity';
import { AccessGuard, type AuthenticatedRequest } from '../auth/access.guard';
import { ProfileResponseDto } from '../http/response.dto';
import { CreateProfileDto } from './dto/create-profile.dto';
import { ProfilesService } from './profiles.service';

@ApiTags('profiles')
@Controller('profiles')
@UseGuards(AccessGuard)
export class ProfilesController {
  constructor(private readonly profiles: ProfilesService) {}

  @Post()
  @ApiCreatedResponse({ type: ProfileResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid profile data' })
  @ApiNotFoundResponse({ description: 'User not found' })
  @ApiConflictResponse({ description: 'Username already exists' })
  create(
    @Body() dto: CreateProfileDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<Profile> {
    if (dto.userId !== request.authUser!.userId) {
      throw new ForbiddenException('You can only create your own profile');
    }
    return this.profiles.create(dto);
  }

  @Get(':id')
  @ApiOkResponse({ type: ProfileResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid profile ID' })
  @ApiNotFoundResponse({ description: 'Profile not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Profile> {
    return this.profiles.findOne(id);
  }
}
