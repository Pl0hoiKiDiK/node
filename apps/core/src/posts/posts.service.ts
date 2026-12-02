import {
  BadRequestException,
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

  async create(dto: CreatePostDto): Promise<Post> {
    const profile = await this.profiles.findOneBy({
      id: dto.profileId,
      deleted: false,
    });
    if (!profile) throw new NotFoundException('Profile not found');

    return this.posts.save(
      this.posts.create({
        id: randomUUID(),
        profileId: profile.id,
        createdById: profile.userId,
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

  async update(id: string, dto: UpdatePostDto): Promise<Post> {
    if (dto.content === undefined) {
      throw new BadRequestException('Provide content to update');
    }
    const post = await this.findOne(id);
    post.content = dto.content;
    post.updatedById = post.createdById;
    return this.posts.save(post);
  }

  async remove(id: string): Promise<void> {
    const post = await this.findOne(id);
    await this.posts.remove(post);
  }
}
