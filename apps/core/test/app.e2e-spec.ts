import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, UnauthorizedException } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { randomUUID } from 'node:crypto';
import { AppModule } from './../src/app.module';
import { configureHttpApp } from './../src/http/configure-http-app';
import { Post } from './../src/database/entities/post.entity';
import { Profile } from './../src/database/entities/profile.entity';
import { User } from './../src/database/entities/user.entity';
import {
  AccessGuard,
  type AuthenticatedRequest,
} from './../src/auth/access.guard';
import { AuthClientService } from './../src/auth/auth-client.service';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let adminId: string;
  let currentActorId: string | undefined;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideGuard(AccessGuard)
      .useValue({
        canActivate(context: {
          switchToHttp(): { getRequest(): AuthenticatedRequest };
        }): boolean {
          if (!currentActorId)
            throw new UnauthorizedException('Access token required');
          context.switchToHttp().getRequest().authUser = {
            userId: currentActorId,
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
    adminId = randomUUID();
    await dataSource.getRepository(User).save({
      id: adminId,
      role: 'Admin',
      disabled: false,
      createdById: null,
      updatedById: null,
    });
    currentActorId = adminId;
  }, 30_000);

  it('/health (GET)', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok' });
  });

  it('connects to PostgreSQL with all required schemas', async () => {
    expect(dataSource.isInitialized).toBe(true);

    const schemas: { schema_name: string }[] = await dataSource.query(
      'SELECT schema_name FROM information_schema.schemata WHERE schema_name = ANY($1) ORDER BY schema_name',
      [['auth', 'main', 'notification']],
    );

    expect(schemas.map(({ schema_name }) => schema_name)).toEqual([
      'auth',
      'main',
      'notification',
    ]);
  });

  it('creates all entity and relationship tables', async () => {
    const tables: { name: string }[] = await dataSource.query(`
      SELECT table_schema || '.' || table_name AS name
      FROM information_schema.tables
      WHERE table_schema IN ('auth', 'main', 'notification')
        AND table_type = 'BASE TABLE'
      ORDER BY name
    `);

    expect(tables.map(({ name }) => name)).toEqual(
      expect.arrayContaining([
        'auth.accounts',
        'auth.users',
        'main.assets',
        'main.chats',
        'main.chats_participants',
        'main.comments',
        'main.comments_likes',
        'main.messages',
        'main.messages_assets',
        'main.posts',
        'main.posts_assets',
        'main.posts_likes',
        'main.profile_configurations',
        'main.profiles',
        'main.profiles_follows',
        'main.profiles_to_profiles_configurations',
        'notification.notifications',
      ]),
    );
  });

  it('keeps cross-schema relationships and unique pairs in PostgreSQL', async () => {
    const constraints: {
      table_name: string;
      target: string | null;
      name: string;
    }[] = await dataSource.query(`
        SELECT conrelid::regclass::text AS table_name,
               CASE WHEN contype = 'f' THEN confrelid::regclass::text ELSE NULL END AS target,
               conname AS name
        FROM pg_constraint
        WHERE conrelid IN (
          'auth.accounts'::regclass,
          'main.profiles'::regclass,
          'main.posts'::regclass,
          'main.posts_likes'::regclass,
          'main.profiles_follows'::regclass,
          'notification.notifications'::regclass
        )
      `);

    expect(constraints).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          table_name: 'auth.accounts',
          target: 'auth.users',
        }),
        expect.objectContaining({
          table_name: 'main.profiles',
          target: 'auth.users',
        }),
        expect.objectContaining({
          table_name: 'main.posts',
          target: 'main.profiles',
        }),
        expect.objectContaining({
          table_name: 'notification.notifications',
          target: 'main.profiles',
        }),
        expect.objectContaining({ name: 'UQ_posts_likes_post_profile' }),
        expect.objectContaining({ name: 'CHK_profiles_follows_not_self' }),
      ]),
    );
  });

  it('exposes Swagger and applies CORS and security headers', async () => {
    await request(app.getHttpServer())
      .get('/api/')
      .expect(200)
      .expect('Content-Type', /html/);
    const docs = await request(app.getHttpServer())
      .get('/api-json')
      .expect(200);
    const document = docs.body as { paths: Record<string, unknown> };
    expect(document.paths).toHaveProperty('/users');
    expect(document.paths).toHaveProperty('/profiles');
    expect(document.paths).toHaveProperty('/posts');

    const health = await request(app.getHttpServer())
      .get('/health')
      .set('Origin', process.env.CLIENT_URL || 'http://localhost:3000')
      .expect(200);
    expect(health.headers['access-control-allow-origin']).toBe(
      process.env.CLIENT_URL || 'http://localhost:3000',
    );
    expect(health.headers['x-content-type-options']).toBe('nosniff');
  });

  it('requires an authenticated user for data routes', async () => {
    currentActorId = undefined;
    try {
      await request(app.getHttpServer()).get('/posts').expect(401);
    } finally {
      currentActorId = adminId;
    }
  });

  it('requires the browser OAuth state cookie on Google callback', async () => {
    const authClient = app.get(AuthClientService);
    const redirectUrl =
      'https://accounts.google.com/o/oauth2/v2/auth?state=test-state';
    const get = jest.spyOn(authClient, 'get').mockResolvedValueOnce({
      redirectUrl,
    });
    const exchange = jest.spyOn(authClient, 'post').mockResolvedValueOnce({
      accessToken: 'test-access',
      refreshToken: 'test-refresh',
      accessExpiresIn: 900,
      refreshExpiresIn: 3600,
      profileComplete: true,
      profileId: randomUUID(),
    });
    try {
      const login = await request(app.getHttpServer())
        .get('/auth/login/google')
        .expect(302);
      const stateCookie = login.headers['set-cookie'];
      expect(stateCookie).toEqual(
        expect.arrayContaining([
          expect.stringContaining('google_oauth_state='),
        ]),
      );
      await request(app.getHttpServer())
        .get('/auth/google/callback?code=test-code&state=test-state')
        .expect(400);
      expect(exchange).not.toHaveBeenCalled();
      await request(app.getHttpServer())
        .get('/auth/google/callback?code=test-code&state=test-state')
        .set('Cookie', stateCookie)
        .expect(302);
      expect(exchange).toHaveBeenCalledTimes(1);
    } finally {
      get.mockRestore();
      exchange.mockRestore();
    }
  });

  it('creates users and profiles, then performs post CRUD with useful errors', async () => {
    let userId: string | undefined;
    let profileId: string | undefined;
    let postId: string | undefined;

    try {
      const userResponse = await request(app.getHttpServer())
        .post('/users')
        .send({})
        .expect(201);
      userId = (userResponse.body as User).id;
      expect(userId).toEqual(expect.any(String));
      currentActorId = userId;

      const username = `test_${randomUUID().replaceAll('-', '').slice(0, 16)}`;
      const profileResponse = await request(app.getHttpServer())
        .post('/profiles')
        .send({
          userId,
          username,
          displayName: 'Test User',
          birthday: '2000-01-01',
        })
        .expect(201);
      profileId = (profileResponse.body as Profile).id;
      expect((profileResponse.body as Profile).userId).toBe(userId);

      await request(app.getHttpServer())
        .post('/profiles')
        .send({
          userId,
          username,
          displayName: 'Duplicate',
          birthday: '2000-01-01',
        })
        .expect(409);

      const created = await request(app.getHttpServer())
        .post('/posts')
        .send({ profileId, content: 'First post' })
        .expect(201);
      postId = (created.body as Post).id;
      expect((created.body as Post).createdById).toBe(userId);

      currentActorId = adminId;
      await request(app.getHttpServer())
        .patch(`/posts/${postId}`)
        .send({ content: 'Not my post' })
        .expect(403);
      currentActorId = userId;

      const listed = await request(app.getHttpServer())
        .get('/posts')
        .expect(200);
      expect((listed.body as { items: Post[] }).items).toEqual(
        expect.arrayContaining([expect.objectContaining({ id: postId })]),
      );

      await request(app.getHttpServer())
        .get(`/posts/${postId}`)
        .expect(200)
        .expect((res) => expect((res.body as Post).content).toBe('First post'));

      await request(app.getHttpServer())
        .patch(`/posts/${postId}`)
        .send({ content: 'Updated post' })
        .expect(200)
        .expect((res) =>
          expect((res.body as Post).content).toBe('Updated post'),
        );

      const invalid = await request(app.getHttpServer())
        .post('/posts')
        .send({ profileId, content: '', extra: 'not allowed' })
        .expect(400);
      expect((invalid.body as { message: string[] }).message).toEqual(
        expect.arrayContaining([expect.stringContaining('property extra')]),
      );
      await request(app.getHttpServer())
        .get(`/posts/${randomUUID()}`)
        .expect(404);
      await request(app.getHttpServer()).get('/posts/not-a-uuid').expect(400);
      await request(app.getHttpServer()).delete(`/users/${userId}`).expect(403);
      currentActorId = adminId;
      await request(app.getHttpServer()).delete(`/users/${userId}`).expect(409);
      currentActorId = userId;

      await request(app.getHttpServer()).delete(`/posts/${postId}`).expect(204);
      await request(app.getHttpServer()).get(`/posts/${postId}`).expect(404);
      postId = undefined;
    } finally {
      currentActorId = adminId;
      if (postId) await dataSource.getRepository(Post).delete(postId);
      if (profileId) await dataSource.getRepository(Profile).delete(profileId);
      if (userId) await dataSource.getRepository(User).delete(userId);
    }
  });

  afterAll(async () => {
    if (app) {
      if (dataSource && adminId)
        await dataSource.getRepository(User).delete(adminId);
      await app.close();
    }
  });
});
