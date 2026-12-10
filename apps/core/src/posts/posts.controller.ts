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
  Query,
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
import { AccessGuard, type AuthenticatedRequest } from '../auth/access.guard';
import { PostPageResponseDto, PostResponseDto } from '../http/response.dto';
import { CreatePostDto } from './dto/create-post.dto';
import { PostQueryDto } from './dto/post-query.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { PostsService, type PostPage, type PostView } from './posts.service';

@ApiTags('posts')
@Controller('posts')
@UseGuards(AccessGuard)
export class PostsController {
  constructor(private readonly posts: PostsService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a post with a caption and optional uploaded assets',
  })
  @ApiCreatedResponse({ type: PostResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid post data or assets' })
  @ApiNotFoundResponse({ description: 'Profile not found' })
  create(
    @Body() dto: CreatePostDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<PostView> {
    return this.posts.create(dto, request.authUser!.userId);
  }

  @Get()
  @ApiOperation({ summary: 'List visible posts with sorting and pagination' })
  @ApiOkResponse({ type: PostPageResponseDto })
  findAll(
    @Query() query: PostQueryDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<PostPage> {
    return this.posts.findAll(query, request.authUser!.userId);
  }

  @Get('feed')
  @ApiOperation({ summary: 'List your posts and posts from accepted follows' })
  @ApiOkResponse({ type: PostPageResponseDto })
  feed(
    @Query() query: PostQueryDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<PostPage> {
    return this.posts.feed(query, request.authUser!.userId);
  }

  @Get('mine')
  @ApiOperation({ summary: 'List your posts, including archived posts' })
  @ApiOkResponse({ type: PostPageResponseDto })
  mine(
    @Query() query: PostQueryDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<PostPage> {
    return this.posts.mine(query, request.authUser!.userId);
  }

  @Get('search')
  @ApiOperation({ summary: 'Search visible post captions' })
  @ApiOkResponse({ type: PostPageResponseDto })
  search(
    @Query() query: PostQueryDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<PostPage> {
    return this.posts.search(query, request.authUser!.userId);
  }

  @Get(':id')
  @ApiOkResponse({ type: PostResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid post ID' })
  @ApiNotFoundResponse({ description: 'Post not found or not visible' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<PostView> {
    return this.posts.findOne(id, request.authUser!.userId);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Edit a post caption or replace its ordered assets',
  })
  @ApiOkResponse({ type: PostResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid post ID or body' })
  @ApiNotFoundResponse({ description: 'Post not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePostDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<PostView> {
    return this.posts.update(id, dto, request.authUser!.userId);
  }

  @Patch(':id/archive')
  @ApiOperation({
    summary: 'Hide one of your posts from other users and feeds',
  })
  @ApiOkResponse({ type: PostResponseDto })
  archive(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<PostView> {
    return this.posts.archive(id, request.authUser!.userId, true);
  }

  @Patch(':id/unarchive')
  @ApiOperation({ summary: 'Make an archived post visible again' })
  @ApiOkResponse({ type: PostResponseDto })
  unarchive(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<PostView> {
    return this.posts.archive(id, request.authUser!.userId, false);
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
