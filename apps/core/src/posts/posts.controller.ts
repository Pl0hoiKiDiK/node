import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Post as PostEntity } from '../database/entities/post.entity';
import { AccessGuard, type AuthenticatedRequest } from '../auth/access.guard';
import { PostResponseDto } from '../http/response.dto';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { PostsService } from './posts.service';

@ApiTags('posts')
@Controller('posts')
@UseGuards(AccessGuard)
export class PostsController {
  constructor(private readonly posts: PostsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a text-only post' })
  @ApiCreatedResponse({ type: PostResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid post data' })
  @ApiNotFoundResponse({ description: 'Profile not found' })
  create(
    @Body() dto: CreatePostDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<PostEntity> {
    return this.posts.create(dto, request.authUser!.userId);
  }

  @Get()
  @ApiOkResponse({ type: PostResponseDto, isArray: true })
  findAll(): Promise<PostEntity[]> {
    return this.posts.findAll();
  }

  @Get(':id')
  @ApiOkResponse({ type: PostResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid post ID' })
  @ApiNotFoundResponse({ description: 'Post not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<PostEntity> {
    return this.posts.findOne(id);
  }

  @Patch(':id')
  @ApiOkResponse({ type: PostResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid ID or body' })
  @ApiNotFoundResponse({ description: 'Post not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePostDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<PostEntity> {
    return this.posts.update(id, dto, request.authUser!.userId);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse()
  @ApiBadRequestResponse({ description: 'Invalid post ID' })
  @ApiNotFoundResponse({ description: 'Post not found' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<void> {
    return this.posts.remove(id, request.authUser!.userId);
  }
}
