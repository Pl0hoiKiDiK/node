import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { Post } from '../database/entities/post.entity';
import { Profile } from '../database/entities/profile.entity';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';

@Injectable()
export class PostsService {
  constructor(
    @InjectRepository(Post) private readonly posts: Repository<Post>,
    @InjectRepository(Profile) private readonly profiles: Repository<Profile>,
  ) {}

  async create(dto: CreatePostDto, actorId: string): Promise<Post> {
    const profile = await this.profiles.findOneBy({
      id: dto.profileId,
      deleted: false,
    });
    if (!profile) throw new NotFoundException('Profile not found');
    if (profile.userId !== actorId) {
      throw new ForbiddenException('You can only post to your own profile');
    }

    return this.posts.save(
      this.posts.create({
        id: randomUUID(),
        profileId: profile.id,
        createdById: actorId,
        updatedById: null,
        content: dto.content,
        isArchived: false,
      }),
    );
  }

  findAll(): Promise<Post[]> {
    return this.posts.find({ order: { createdAt: 'DESC' }, take: 50 });
  }

  async findOne(id: string): Promise<Post> {
    const post = await this.posts.findOneBy({ id });
    if (!post) throw new NotFoundException('Post not found');
    return post;
  }

  async update(id: string, dto: UpdatePostDto, actorId: string): Promise<Post> {
    if (dto.content === undefined) {
      throw new BadRequestException('Provide content to update');
    }
    const post = await this.findOne(id);
    if (post.createdById !== actorId) {
      throw new ForbiddenException('You can only edit your own posts');
    }
    post.content = dto.content;
    post.updatedById = actorId;
    return this.posts.save(post);
  }

  async remove(id: string, actorId: string): Promise<void> {
    const post = await this.findOne(id);
    if (post.createdById !== actorId) {
      throw new ForbiddenException('You can only delete your own posts');
    }
    await this.posts.remove(post);
  }
}
