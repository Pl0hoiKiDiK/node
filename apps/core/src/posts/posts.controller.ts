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
import { PostResponseDto } from '../http/response.dto';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { PostsService } from './posts.service';

@ApiTags('posts')
@Controller('posts')
export class PostsController {
  constructor(private readonly posts: PostsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a text-only post' })
  @ApiCreatedResponse({ type: PostResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid post data' })
  @ApiNotFoundResponse({ description: 'Profile not found' })
  create(@Body() dto: CreatePostDto): Promise<PostEntity> {
    return this.posts.create(dto);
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
  ): Promise<PostEntity> {
    return this.posts.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse()
  @ApiBadRequestResponse({ description: 'Invalid post ID' })
  @ApiNotFoundResponse({ description: 'Post not found' })
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.posts.remove(id);
  }
}
