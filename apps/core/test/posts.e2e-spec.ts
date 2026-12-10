import { INestApplication, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import {
  AccessGuard,
  type AuthenticatedRequest,
} from '../src/auth/access.guard';
import { Asset } from '../src/database/entities/asset.entity';
import { ProfileFollow } from '../src/database/entities/profile-follow.entity';
import { Profile } from '../src/database/entities/profile.entity';
import { Post } from '../src/database/entities/post.entity';
import { User } from '../src/database/entities/user.entity';
import { configureHttpApp } from '../src/http/configure-http-app';

describe('Posts and assets (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let actorId: string | undefined;
  let ownerId: string;
  let viewerId: string;
  let ownerProfileId: string;
  let viewerProfileId: string;
  let uploadPath: string;
  const originalUploadPath = process.env.UPLOAD_PATH;
  const postIds: string[] = [];
  const assetIds: string[] = [];

  beforeAll(async () => {
    uploadPath = await mkdtemp(join(tmpdir(), 'innogram-pr4-'));
    process.env.UPLOAD_PATH = uploadPath;
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideGuard(AccessGuard)
      .useValue({
        canActivate(context: {
          switchToHttp(): { getRequest(): AuthenticatedRequest };
        }): boolean {
          if (!actorId)
            throw new UnauthorizedException('Access token required');
          context.switchToHttp().getRequest().authUser = {
            userId: actorId,
            tokenId: 'test',
            expiresAt: Math.floor(Date.now() / 1000) + 60,
            profileComplete: true,
            profileId: null,
          };
          return true;
        },
      })
      .compile();
    app = moduleFixture.createNestApplication();
    configureHttpApp(app);
    await app.init();
    dataSource = app.get(DataSource);

    ownerId = randomUUID();
    viewerId = randomUUID();
    ownerProfileId = randomUUID();
    viewerProfileId = randomUUID();
    await dataSource.getRepository(User).save([
      {
        id: ownerId,
        role: 'User',
        disabled: false,
        createdById: null,
        updatedById: null,
      },
      {
        id: viewerId,
        role: 'User',
        disabled: false,
        createdById: null,
        updatedById: null,
      },
    ]);
    await dataSource.getRepository(Profile).save([
      {
        id: ownerProfileId,
        userId: ownerId,
        username: `owner_${ownerId.slice(0, 8)}`,
        displayName: 'Owner',
        birthday: '2000-01-01',
        bio: null,
        avatarUrl: null,
        isPublic: true,
        deleted: false,
        createdById: ownerId,
        updatedById: null,
      },
      {
        id: viewerProfileId,
        userId: viewerId,
        username: `viewer_${viewerId.slice(0, 8)}`,
        displayName: 'Viewer',
        birthday: '2000-01-01',
        bio: null,
        avatarUrl: null,
        isPublic: true,
        deleted: false,
        createdById: viewerId,
        updatedById: null,
      },
    ]);
    actorId = ownerId;
  }, 30_000);

  it('uploads media, manages visibility, and pages a followed feed', async () => {
    const server = app.getHttpServer();
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+tmc8AAAAASUVORK5CYII=',
      'base64',
    );
    const uploaded = await request(server)
      .post('/assets')
      .attach('file', png, { filename: 'pixel.png', contentType: 'image/png' })
      .expect(201);
    const assetId = (uploaded.body as { id: string }).id;
    assetIds.push(assetId);
    expect(uploaded.body).toMatchObject({
      fileName: 'pixel.png',
      fileType: 'image/png',
    });
    const secondUpload = await request(server)
      .post('/assets')
      .attach('file', png, { filename: 'second.png', contentType: 'image/png' })
      .expect(201);
    const secondAssetId = (secondUpload.body as { id: string }).id;
    assetIds.push(secondAssetId);

    const first = await request(server)
      .post('/posts')
      .send({
        profileId: ownerProfileId,
        content: 'Launch image',
        assetIds: [assetId, secondAssetId],
      })
      .expect(201);
    const firstId = (first.body as { id: string }).id;
    postIds.push(firstId);
    expect(first.body).toMatchObject({
      assets: [
        expect.objectContaining({ id: assetId, orderIndex: 0 }),
        expect.objectContaining({ id: secondAssetId, orderIndex: 1 }),
      ],
    });
    await request(server)
      .get(`/assets/${assetId}/file`)
      .expect(200)
      .expect('Content-Type', /image\/png/);
    await request(server)
      .get(`/assets/${assetId}/file`)
      .set('Range', 'bytes=0-3')
      .expect(206)
      .expect('Content-Range', `bytes 0-3/${png.length}`)
      .expect('Content-Length', '4');
    await request(server)
      .get(`/assets/${assetId}/file`)
      .set('Range', 'bytes=999-')
      .expect(416)
      .expect('Content-Range', `bytes */${png.length}`);
    await request(server).delete(`/assets/${assetId}`).expect(409);
    await request(server)
      .patch(`/posts/${firstId}`)
      .send({ content: '   ' })
      .expect(400);

    const second = await request(server)
      .post('/posts')
      .send({ profileId: ownerProfileId, content: 'Another update' })
      .expect(201);
    const secondId = (second.body as { id: string }).id;
    postIds.push(secondId);

    actorId = viewerId;
    await request(server)
      .post('/posts')
      .send({ profileId: ownerProfileId, content: 'No' })
      .expect(403);
    await request(server)
      .post('/posts')
      .send({
        profileId: viewerProfileId,
        content: 'Borrowed image',
        assetIds: [assetId],
      })
      .expect(400);
    await request(server)
      .patch(`/posts/${firstId}`)
      .send({ content: 'No' })
      .expect(403);
    await request(server).get(`/assets/${assetId}/file`).expect(200);

    const profileRepo = dataSource.getRepository(Profile);
    await profileRepo.update(ownerProfileId, { isPublic: false });
    await request(server).get(`/posts/${firstId}`).expect(404);
    await request(server).get(`/assets/${assetId}/file`).expect(404);
    const beforeFollow = await request(server).get('/posts/feed').expect(200);
    expect((beforeFollow.body as { total: number }).total).toBe(0);

    const followId = randomUUID();
    const followRepo = dataSource.getRepository(ProfileFollow);
    await followRepo.save({
      id: followId,
      followerProfileId: viewerProfileId,
      followedProfileId: ownerProfileId,
      accepted: false,
      createdById: viewerId,
      updatedById: null,
    });
    await request(server)
      .get('/posts/feed')
      .expect(200)
      .expect((res) => {
        expect((res.body as { total: number }).total).toBe(0);
      });
    await followRepo.update(followId, { accepted: true });

    const firstPage = await request(server)
      .get('/posts/feed?limit=1&page=1&sortBy=createdAt&sortOrder=ASC')
      .expect(200);
    const nextPage = await request(server)
      .get('/posts/feed?limit=1&page=2&sortBy=createdAt&sortOrder=ASC')
      .expect(200);
    expect(firstPage.body).toMatchObject({ page: 1, limit: 1, total: 2 });
    expect(nextPage.body).toMatchObject({ page: 2, limit: 1, total: 2 });
    const returnedIds = [firstPage.body.items[0].id, nextPage.body.items[0].id];
    expect(returnedIds.sort()).toEqual([firstId, secondId].sort());
    await request(server).get(`/posts/${firstId}`).expect(200);
    await request(server).get(`/assets/${assetId}/file`).expect(200);

    const searched = await request(server)
      .get('/posts/search?q=Launch')
      .expect(200);
    expect(searched.body).toMatchObject({
      total: 1,
      items: [expect.objectContaining({ id: firstId })],
    });
    await request(server)
      .get('/posts/search?q=%25')
      .expect(200)
      .expect((res) => expect((res.body as { total: number }).total).toBe(0));
    await request(server).get('/posts/search').expect(400);
    await request(server).get('/posts?limit=0').expect(400);
    await request(server).get('/posts?page=99999999999999').expect(400);

    actorId = ownerId;
    await request(server).patch(`/posts/${firstId}/archive`).expect(200);
    const mine = await request(server).get('/posts/mine').expect(200);
    expect(mine.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: firstId, isArchived: true }),
      ]),
    );
    actorId = viewerId;
    await request(server).get(`/posts/${firstId}`).expect(404);
    await request(server).get(`/assets/${assetId}/file`).expect(404);
    await request(server)
      .get('/posts/feed')
      .expect(200)
      .expect((res) => {
        expect((res.body as { total: number }).total).toBe(1);
      });
    actorId = ownerId;
    await request(server).patch(`/posts/${firstId}/unarchive`).expect(200);
    const reordered = await request(server)
      .patch(`/posts/${firstId}`)
      .send({ assetIds: [secondAssetId, assetId] })
      .expect(200);
    expect(
      (reordered.body as { assets: { id: string }[] }).assets.map(
        (asset) => asset.id,
      ),
    ).toEqual([secondAssetId, assetId]);
    actorId = viewerId;
    await request(server)
      .get('/posts/feed?limit=1')
      .expect(200)
      .expect((res) => {
        expect((res.body as { items: { id: string }[] }).items[0].id).toBe(
          firstId,
        );
      });
    actorId = ownerId;
    await request(server)
      .patch(`/posts/${firstId}`)
      .send({ content: 'Edited', assetIds: [] })
      .expect(200);
    await request(server).delete(`/assets/${assetId}`).expect(204);
    await request(server).delete(`/assets/${secondAssetId}`).expect(204);
    await request(server).get(`/assets/${assetId}`).expect(404);
    await request(server).delete(`/posts/${firstId}`).expect(204);
    await request(server).delete(`/posts/${secondId}`).expect(204);
    postIds.length = 0;
  }, 30_000);

  it('rejects invalid files and too many attachments', async () => {
    const server = app.getHttpServer();
    actorId = ownerId;
    await request(server)
      .post('/assets')
      .attach('file', Buffer.from('not a png'), {
        filename: 'fake.png',
        contentType: 'image/png',
      })
      .expect(400);
    await request(server)
      .post('/assets')
      .attach('file', Buffer.from('not an image'), {
        filename: 'fake.png',
        contentType: 'constructor',
      })
      .expect(400);
    await request(server)
      .post('/posts')
      .send({
        profileId: ownerProfileId,
        content: 'Invalid',
        assetIds: Array.from({ length: 11 }, () => randomUUID()),
      })
      .expect(400);
    await request(server)
      .post('/posts')
      .send({ profileId: ownerProfileId, content: '   ' })
      .expect(400);
  });

  afterAll(async () => {
    if (dataSource) {
      for (const id of postIds) await dataSource.getRepository(Post).delete(id);
      for (const id of assetIds)
        await dataSource.getRepository(Asset).delete(id);
      if (ownerProfileId && viewerProfileId) {
        await dataSource.getRepository(ProfileFollow).delete({
          followerProfileId: viewerProfileId,
          followedProfileId: ownerProfileId,
        });
        await dataSource
          .getRepository(Profile)
          .delete([ownerProfileId, viewerProfileId]);
      }
      if (ownerId && viewerId)
        await dataSource.getRepository(User).delete([ownerId, viewerId]);
    }
    if (app) await app.close();
    if (originalUploadPath === undefined) delete process.env.UPLOAD_PATH;
    else process.env.UPLOAD_PATH = originalUploadPath;
    if (
      uploadPath &&
      dirname(uploadPath) === tmpdir() &&
      basename(uploadPath).startsWith('innogram-pr4-')
    ) {
      await rm(uploadPath, { recursive: true, force: true });
    }
  });
});
