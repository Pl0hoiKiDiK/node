import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { createReadStream } from 'node:fs';
import { mkdir, stat, unlink, writeFile } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { DataSource, Repository } from 'typeorm';
import { Asset } from '../database/entities/asset.entity';
import { PostAsset } from '../database/entities/post-asset.entity';
import { getUploadPath } from './upload.config';

export interface AssetView {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  orderIndex: number;
  url: string;
}

export interface AssetFile {
  file?: StreamableFile;
  size: number;
  start?: number;
  end?: number;
}

const allowedTypes: Record<
  string,
  { extension: string; matches: (data: Buffer) => boolean }
> = {
  'image/png': {
    extension: '.png',
    matches: (data) =>
      data.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')),
  },
  'image/jpeg': {
    extension: '.jpg',
    matches: (data) =>
      data.length >= 3 &&
      data.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex')),
  },
  'image/webp': {
    extension: '.webp',
    matches: (data) =>
      data.toString('ascii', 0, 4) === 'RIFF' &&
      data.toString('ascii', 8, 12) === 'WEBP',
  },
  'video/mp4': {
    extension: '.mp4',
    matches: (data) =>
      data.toString('ascii', 4, 8) === 'ftyp' &&
      ['isom', 'iso2', 'avc1', 'mp41', 'mp42', 'M4V '].includes(
        data.toString('ascii', 8, 12),
      ),
  },
  'video/webm': {
    extension: '.webm',
    matches: (data) =>
      data.subarray(0, 4).equals(Buffer.from('1a45dfa3', 'hex')),
  },
};

@Injectable()
export class AssetsService {
  private readonly uploadPath: string;

  constructor(
    @InjectRepository(Asset) private readonly assets: Repository<Asset>,
    @InjectRepository(PostAsset)
    private readonly postAssets: Repository<PostAsset>,
    private readonly dataSource: DataSource,
    config: ConfigService,
  ) {
    this.uploadPath = getUploadPath(config);
  }

  toView(asset: Asset, orderIndex = asset.orderIndex): AssetView {
    return {
      id: asset.id,
      fileName: asset.fileName,
      fileType: asset.fileType,
      fileSize: asset.fileSize,
      orderIndex,
      url: `/assets/${asset.id}/file`,
    };
  }

  async upload(
    file: Express.Multer.File | undefined,
    actorId: string,
  ): Promise<AssetView> {
    if (!file || !file.buffer?.length)
      throw new BadRequestException('File is required');
    const type = Object.hasOwn(allowedTypes, file.mimetype)
      ? allowedTypes[file.mimetype]
      : undefined;
    if (!type || !type.matches(file.buffer)) {
      throw new BadRequestException(
        'Only PNG, JPEG, WebP, MP4, and WebM files are supported',
      );
    }
    const fileName = basename(file.originalname.replaceAll('\\', '/'));
    if (
      !fileName ||
      fileName.length > 255 ||
      [...fileName].some((char) => {
        const code = char.charCodeAt(0);
        return code < 32 || code === 127;
      })
    ) {
      throw new BadRequestException('Invalid file name');
    }
    const storedName = `${randomUUID()}${type.extension}`;
    const filePath = join(this.uploadPath, storedName);
    await mkdir(this.uploadPath, { recursive: true });
    await writeFile(filePath, file.buffer, { flag: 'wx' });
    try {
      const asset = await this.assets.save(
        this.assets.create({
          id: randomUUID(),
          fileName,
          filePath: storedName,
          fileType: file.mimetype,
          fileSize: file.size,
          orderIndex: 0,
          createdById: actorId,
          updatedById: null,
        }),
      );
      return this.toView(asset);
    } catch (error) {
      await unlink(filePath).catch(() => undefined);
      throw error;
    }
  }

  async findVisible(id: string, actorId: string): Promise<Asset> {
    const asset = await this.assets.findOneBy({ id });
    if (!asset) throw new NotFoundException('Asset not found');
    if (asset.createdById === actorId) return asset;
    const rows: { allowed: number }[] = await this.dataSource.query(
      `SELECT 1 AS allowed FROM main.posts_assets link
       JOIN main.posts post ON post.id = link.post_id
       JOIN main.profiles author_profile ON author_profile.id = post.profile_id
       WHERE link.asset_id = $1 AND post.is_archived = false AND author_profile.deleted = false
         AND (author_profile.is_public = true OR EXISTS (
           SELECT 1 FROM main.profiles_follows follow
           JOIN main.profiles viewer_profile ON viewer_profile.id = follow.follower_profile_id
           WHERE follow.followed_profile_id = author_profile.id
             AND follow.accepted = true AND viewer_profile.user_id = $2
             AND viewer_profile.deleted = false
         )) LIMIT 1`,
      [id, actorId],
    );
    if (!rows.length) throw new NotFoundException('Asset not found');
    return asset;
  }

  async getMetadata(id: string, actorId: string): Promise<AssetView> {
    return this.toView(await this.findVisible(id, actorId));
  }

  async getFile(
    id: string,
    actorId: string,
    rangeHeader?: string,
  ): Promise<AssetFile> {
    const asset = await this.findVisible(id, actorId);
    if (
      basename(asset.filePath) !== asset.filePath ||
      extname(asset.filePath) === ''
    ) {
      throw new NotFoundException('Asset file not found');
    }
    const path = join(this.uploadPath, asset.filePath);
    let size: number;
    try {
      size = (await stat(path)).size;
    } catch {
      throw new NotFoundException('Asset file not found');
    }
    if (!rangeHeader) {
      return {
        file: new StreamableFile(createReadStream(path), {
          type: asset.fileType,
          length: size,
        }),
        size,
      };
    }

    const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
    if (!match || (!match[1] && !match[2])) return { size };
    const first = match[1] ? Number(match[1]) : undefined;
    const last = match[2] ? Number(match[2]) : undefined;
    if (
      (first !== undefined && !Number.isSafeInteger(first)) ||
      (last !== undefined && !Number.isSafeInteger(last))
    ) {
      return { size };
    }
    const start = first ?? Math.max(0, size - last!);
    const end =
      first === undefined ? size - 1 : Math.min(last ?? size - 1, size - 1);
    if (
      size === 0 ||
      start >= size ||
      end < start ||
      (first === undefined && last === 0)
    ) {
      return { size };
    }
    return {
      file: new StreamableFile(createReadStream(path, { start, end }), {
        type: asset.fileType,
        length: end - start + 1,
      }),
      size,
      start,
      end,
    };
  }

  async remove(id: string, actorId: string): Promise<void> {
    const asset = await this.assets.findOneBy({ id });
    if (!asset) throw new NotFoundException('Asset not found');
    if (asset.createdById !== actorId)
      throw new ForbiddenException('You can only delete your own assets');
    if (await this.postAssets.existsBy({ assetId: id })) {
      throw new ConflictException(
        'Remove the asset from posts before deleting it',
      );
    }
    await this.assets.delete(id);
    await unlink(join(this.uploadPath, asset.filePath)).catch(
      (error: NodeJS.ErrnoException) => {
        if (error.code !== 'ENOENT')
          console.error('Failed to remove asset file:', error);
      },
    );
  }
}
