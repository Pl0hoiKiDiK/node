import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import {
  Brackets,
  DataSource,
  In,
  Repository,
  SelectQueryBuilder,
} from 'typeorm';
import { Asset } from '../database/entities/asset.entity';
import { PostAsset } from '../database/entities/post-asset.entity';
import { Post } from '../database/entities/post.entity';
import { ProfileFollow } from '../database/entities/profile-follow.entity';
import { Profile } from '../database/entities/profile.entity';
import { AssetsService, type AssetView } from './assets.service';
import { CreatePostDto } from './dto/create-post.dto';
import { PostQueryDto } from './dto/post-query.dto';
import { UpdatePostDto } from './dto/update-post.dto';

export interface PostView {
  id: string;
  profileId: string;
  content: string;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
  createdById: string;
  updatedById: string | null;
  assets: AssetView[];
}

export interface PostPage {
  items: PostView[];
  page: number;
  limit: number;
  total: number;
}

@Injectable()
export class PostsService {
  constructor(
    @InjectRepository(Post) private readonly posts: Repository<Post>,
    @InjectRepository(Profile) private readonly profiles: Repository<Profile>,
    @InjectRepository(Asset) private readonly assets: Repository<Asset>,
    @InjectRepository(PostAsset) private readonly links: Repository<PostAsset>,
    @InjectRepository(ProfileFollow)
    private readonly follows: Repository<ProfileFollow>,
    private readonly dataSource: DataSource,
    private readonly assetService: AssetsService,
  ) {}

  async create(dto: CreatePostDto, actorId: string): Promise<PostView> {
    const profile = await this.profiles.findOneBy({
      id: dto.profileId,
      deleted: false,
    });
    if (!profile) throw new NotFoundException('Profile not found');
    if (profile.userId !== actorId) {
      throw new ForbiddenException('You can only post to your own profile');
    }
    await this.validateAssets(dto.assetIds ?? [], actorId);
    const post = await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Post);
      const saved = await repository.save(
        repository.create({
          id: randomUUID(),
          profileId: profile.id,
          createdById: actorId,
          updatedById: null,
          content: dto.content,
          isArchived: false,
        }),
      );
      await this.attachAssets(
        manager.getRepository(PostAsset),
        saved.id,
        dto.assetIds ?? [],
        actorId,
      );
      return saved;
    });
    return this.toView(post);
  }

  async findAll(query: PostQueryDto, actorId: string): Promise<PostPage> {
    const builder = this.visiblePosts(actorId);
    if (query.profileId)
      builder.andWhere('post.profileId = :profileId', {
        profileId: query.profileId,
      });
    return this.paginate(builder, query);
  }

  async feed(query: PostQueryDto, actorId: string): Promise<PostPage> {
    const builder = this.posts
      .createQueryBuilder('post')
      .innerJoin('post.profile', 'authorProfile')
      .where('authorProfile.deleted = false')
      .andWhere('post.isArchived = false')
      .andWhere(
        new Brackets((scope) => {
          scope
            .where('authorProfile.userId = :actorId', { actorId })
            .orWhere(this.acceptedFollowSql(), { actorId });
        }),
      );
    return this.paginate(builder, query);
  }

  async mine(query: PostQueryDto, actorId: string): Promise<PostPage> {
    const builder = this.posts
      .createQueryBuilder('post')
      .innerJoin('post.profile', 'authorProfile')
      .where('authorProfile.userId = :actorId', { actorId })
      .andWhere('authorProfile.deleted = false');
    return this.paginate(builder, query);
  }

  async search(query: PostQueryDto, actorId: string): Promise<PostPage> {
    if (!query.q?.trim()) throw new BadRequestException('q is required');
    return this.paginate(this.visiblePosts(actorId), query);
  }

  async findOne(id: string, actorId: string): Promise<PostView> {
    const post = await this.posts.findOne({
      where: { id },
      relations: { profile: true },
    });
    if (!post || post.profile.deleted)
      throw new NotFoundException('Post not found');
    if (post.profile.userId !== actorId) {
      if (post.isArchived) throw new NotFoundException('Post not found');
      if (
        !post.profile.isPublic &&
        !(await this.isFollowing(actorId, post.profileId))
      ) {
        throw new NotFoundException('Post not found');
      }
    }
    return this.toView(post);
  }

  async update(
    id: string,
    dto: UpdatePostDto,
    actorId: string,
  ): Promise<PostView> {
    if (dto.content === undefined && dto.assetIds === undefined) {
      throw new BadRequestException('Provide content or assetIds to update');
    }
    const post = await this.findOwned(id, actorId);
    if (dto.assetIds !== undefined)
      await this.validateAssets(dto.assetIds, actorId);
    const updated = await this.dataSource.transaction(async (manager) => {
      if (dto.content !== undefined) post.content = dto.content;
      post.updatedById = actorId;
      const saved = await manager.getRepository(Post).save(post);
      if (dto.assetIds !== undefined) {
        await manager.getRepository(PostAsset).delete({ postId: id });
        await this.attachAssets(
          manager.getRepository(PostAsset),
          id,
          dto.assetIds,
          actorId,
        );
      }
      return saved;
    });
    return this.toView(updated);
  }

  async archive(
    id: string,
    actorId: string,
    archived: boolean,
  ): Promise<PostView> {
    const post = await this.findOwned(id, actorId);
    post.isArchived = archived;
    post.updatedById = actorId;
    return this.toView(await this.posts.save(post));
  }

  async remove(id: string, actorId: string): Promise<void> {
    const post = await this.findOwned(id, actorId);
    await this.posts.remove(post);
  }

  private async findOwned(id: string, actorId: string): Promise<Post> {
    const post = await this.posts.findOneBy({ id });
    if (!post) throw new NotFoundException('Post not found');
    if (post.createdById !== actorId) {
      throw new ForbiddenException('You can only change your own posts');
    }
    return post;
  }

  private async validateAssets(ids: string[], actorId: string): Promise<void> {
    if (!ids.length) return;
    if (ids.length > 10 || new Set(ids).size !== ids.length) {
      throw new BadRequestException(
        'A post can contain up to 10 distinct assets',
      );
    }
    const assets = await this.assets.findBy({
      id: In(ids),
      createdById: actorId,
    });
    if (assets.length !== ids.length) {
      throw new BadRequestException('All assets must exist and belong to you');
    }
  }

  private async attachAssets(
    repository: Repository<PostAsset>,
    postId: string,
    ids: string[],
    actorId: string,
  ): Promise<void> {
    if (!ids.length) return;
    await repository.save(
      ids.map((assetId, index) =>
        repository.create({
          id: randomUUID(),
          postId,
          assetId,
          orderIndex: index,
          createdById: actorId,
          updatedById: null,
        }),
      ),
    );
  }

  private acceptedFollowSql(): string {
    return `EXISTS (
      SELECT 1 FROM main.profiles_follows follow
      JOIN main.profiles viewer_profile ON viewer_profile.id = follow.follower_profile_id
      WHERE follow.followed_profile_id = "authorProfile".id
        AND follow.accepted = true AND viewer_profile.user_id = :actorId
        AND viewer_profile.deleted = false
    )`;
  }

  private visiblePosts(actorId: string): SelectQueryBuilder<Post> {
    return this.posts
      .createQueryBuilder('post')
      .innerJoin('post.profile', 'authorProfile')
      .where('authorProfile.deleted = false')
      .andWhere('post.isArchived = false')
      .andWhere(
        new Brackets((scope) => {
          scope
            .where('authorProfile.isPublic = true')
            .orWhere('authorProfile.userId = :actorId', { actorId })
            .orWhere(this.acceptedFollowSql(), { actorId });
        }),
      );
  }

  private async isFollowing(
    actorId: string,
    followedProfileId: string,
  ): Promise<boolean> {
    const count = await this.follows
      .createQueryBuilder('follow')
      .innerJoin('follow.followerProfile', 'viewerProfile')
      .where('follow.followedProfileId = :followedProfileId', {
        followedProfileId,
      })
      .andWhere('follow.accepted = true')
      .andWhere('viewerProfile.userId = :actorId', { actorId })
      .andWhere('viewerProfile.deleted = false')
      .getCount();
    return count > 0;
  }

  private async paginate(
    builder: SelectQueryBuilder<Post>,
    query: PostQueryDto,
  ): Promise<PostPage> {
    if (query.q?.trim()) {
      builder.andWhere('post.content ILIKE :search', {
        search: `%${query.q.trim().replace(/[\\%_]/g, '\\$&')}%`,
      });
    }
    const [posts, total] = await builder
      .orderBy(`post.${query.sortBy}`, query.sortOrder)
      .addOrderBy('post.id', query.sortOrder)
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    const assetsByPost = new Map<string, AssetView[]>();
    if (posts.length) {
      const links = await this.links.find({
        where: { postId: In(posts.map((post) => post.id)) },
        relations: { asset: true },
        order: { orderIndex: 'ASC' },
      });
      for (const link of links) {
        const assets = assetsByPost.get(link.postId) ?? [];
        assets.push(this.assetService.toView(link.asset, link.orderIndex));
        assetsByPost.set(link.postId, assets);
      }
    }
    return {
      items: posts.map((post) =>
        this.toViewFields(post, assetsByPost.get(post.id) ?? []),
      ),
      page: query.page,
      limit: query.limit,
      total,
    };
  }

  private async toView(post: Post): Promise<PostView> {
    const links = await this.links.find({
      where: { postId: post.id },
      relations: { asset: true },
      order: { orderIndex: 'ASC' },
    });
    return this.toViewFields(
      post,
      links.map((link) =>
        this.assetService.toView(link.asset, link.orderIndex),
      ),
    );
  }

  private toViewFields(post: Post, assets: AssetView[]): PostView {
    return {
      id: post.id,
      profileId: post.profileId,
      content: post.content,
      isArchived: post.isArchived,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
      createdById: post.createdById,
      updatedById: post.updatedById,
      assets,
    };
  }
}
