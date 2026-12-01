import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    dataSource = app.get(DataSource);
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

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });
});
