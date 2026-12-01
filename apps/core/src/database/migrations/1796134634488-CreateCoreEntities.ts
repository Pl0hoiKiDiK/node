import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCoreEntities1796134634488 implements MigrationInterface {
  name = 'CreateCoreEntities1796134634488';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "auth"."users" ("id" character varying(36) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "role" character varying(20) NOT NULL DEFAULT 'User', "disabled" boolean NOT NULL DEFAULT false, "created_by" character varying(36), "updated_by" character varying(36), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth"."accounts" ("id" character varying(36) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "created_by" character varying(36) NOT NULL, "updated_by" character varying(36), "user_id" character varying(36) NOT NULL, "email" character varying(255) NOT NULL, "password_hash" character varying(255) NOT NULL, "provider" character varying(20) NOT NULL DEFAULT 'local', "provider_id" character varying(255), "last_login_at" TIMESTAMP, CONSTRAINT "UQ_ee66de6cdc53993296d1ceb8aa0" UNIQUE ("email"), CONSTRAINT "PK_5a7a02c20412299d198e097a8fe" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "main"."assets" ("id" character varying(36) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "created_by" character varying(36) NOT NULL, "updated_by" character varying(36), "file_name" character varying(255) NOT NULL, "file_path" character varying(500) NOT NULL, "file_type" character varying(100) NOT NULL, "file_size" integer NOT NULL, "order_index" integer NOT NULL DEFAULT '0', CONSTRAINT "PK_da96729a8b113377cfb6a62439c" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "main"."chats" ("id" character varying(36) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "created_by" character varying(36) NOT NULL, "updated_by" character varying(36), "name" character varying(100) NOT NULL, "description" text, "type" character varying(20) NOT NULL DEFAULT 'private', CONSTRAINT "PK_0117647b3c4a4e5ff198aeb6206" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "main"."profiles" ("id" character varying(36) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "created_by" character varying(36) NOT NULL, "updated_by" character varying(36), "user_id" character varying(36) NOT NULL, "username" character varying(50) NOT NULL, "display_name" character varying(100) NOT NULL, "birthday" date NOT NULL, "bio" text, "avatar_url" character varying(500), "is_public" boolean NOT NULL DEFAULT true, "deleted" boolean NOT NULL DEFAULT false, CONSTRAINT "UQ_d1ea35db5be7c08520d70dc03f8" UNIQUE ("username"), CONSTRAINT "PK_8e520eb4da7dc01d0e190447c8e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "main"."chats_participants" ("id" character varying(36) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "created_by" character varying(36) NOT NULL, "updated_by" character varying(36), "profile_id" character varying(36) NOT NULL, "chat_id" character varying(36) NOT NULL, "role" character varying(20) NOT NULL DEFAULT 'member', "joined_at" TIMESTAMP NOT NULL DEFAULT now(), "left_at" TIMESTAMP, CONSTRAINT "UQ_chats_participants_pair" UNIQUE ("profile_id", "chat_id"), CONSTRAINT "PK_bb39212ca0dee99682bd6904cdd" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "main"."posts" ("id" character varying(36) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "created_by" character varying(36) NOT NULL, "updated_by" character varying(36), "profile_id" character varying(36) NOT NULL, "content" text NOT NULL, "is_archived" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_2829ac61eff60fcec60d7274b9e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "main"."comments" ("id" character varying(36) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "created_by" character varying(36) NOT NULL, "updated_by" character varying(36), "post_id" character varying(36) NOT NULL, "profile_id" character varying(36) NOT NULL, "parent_comment_id" character varying(36), "content" text NOT NULL, CONSTRAINT "PK_8bf68bc960f2b69e818bdb90dcb" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "main"."comments_likes" ("id" character varying(36) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "created_by" character varying(36) NOT NULL, "updated_by" character varying(36), "comment_id" character varying(36) NOT NULL, "profile_id" character varying(36) NOT NULL, CONSTRAINT "UQ_comments_likes_comment_profile" UNIQUE ("comment_id", "profile_id"), CONSTRAINT "PK_76e988dd40034228052b54157cb" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "main"."messages" ("id" character varying(36) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "created_by" character varying(36) NOT NULL, "updated_by" character varying(36), "chat_id" character varying(36) NOT NULL, "profile_id" character varying(36) NOT NULL, "content" text NOT NULL, "reply_to_message_id" character varying(36), "is_edited" boolean NOT NULL DEFAULT false, "deleted" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_18325f38ae6de43878487eff986" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "main"."messages_assets" ("id" character varying(36) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "created_by" character varying(36) NOT NULL, "updated_by" character varying(36), "message_id" character varying(36) NOT NULL, "asset_id" character varying(36) NOT NULL, "order_index" integer NOT NULL DEFAULT '0', CONSTRAINT "UQ_messages_assets_message_asset" UNIQUE ("message_id", "asset_id"), CONSTRAINT "PK_4d47a1f95626bec47fa39c0bdd9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "notification"."notifications" ("id" character varying(36) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "created_by" character varying(36) NOT NULL, "updated_by" character varying(36), "recipient_profile_id" character varying(36) NOT NULL, "type" character varying(20) NOT NULL, "title" character varying(255) NOT NULL, "message" text NOT NULL, "data" jsonb, "is_read" boolean NOT NULL DEFAULT false, "read_at" TIMESTAMP, CONSTRAINT "PK_6a72c3c0f683f6462415e653c3a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "main"."posts_assets" ("id" character varying(36) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "created_by" character varying(36) NOT NULL, "updated_by" character varying(36), "post_id" character varying(36) NOT NULL, "asset_id" character varying(36) NOT NULL, "order_index" integer NOT NULL DEFAULT '0', CONSTRAINT "UQ_posts_assets_post_asset" UNIQUE ("post_id", "asset_id"), CONSTRAINT "PK_c09218a1fdc5f87ee3dd32a8562" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "main"."posts_likes" ("id" character varying(36) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "created_by" character varying(36) NOT NULL, "updated_by" character varying(36), "post_id" character varying(36) NOT NULL, "profile_id" character varying(36) NOT NULL, CONSTRAINT "UQ_posts_likes_post_profile" UNIQUE ("post_id", "profile_id"), CONSTRAINT "PK_2038d34048d51b766bca272ff5e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "main"."profile_configurations" ("id" character varying(36) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "created_by" character varying(36) NOT NULL, "updated_by" character varying(36), "config_key" character varying(100) NOT NULL, "is_admin_accessible_only" boolean NOT NULL DEFAULT false, CONSTRAINT "UQ_ce2488aa4a60ee9932e03a85ee8" UNIQUE ("config_key"), CONSTRAINT "PK_05de79a7016d27b9fc83edba37b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "main"."profiles_follows" ("id" character varying(36) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "created_by" character varying(36) NOT NULL, "updated_by" character varying(36), "follower_profile_id" character varying(36) NOT NULL, "followed_profile_id" character varying(36) NOT NULL, "accepted" boolean, CONSTRAINT "UQ_profiles_follows_pair" UNIQUE ("follower_profile_id", "followed_profile_id"), CONSTRAINT "CHK_profiles_follows_not_self" CHECK ("follower_profile_id" <> "followed_profile_id"), CONSTRAINT "PK_2afda6a64450b244f2afc2340f6" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "main"."profiles_to_profiles_configurations" ("id" character varying(36) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "created_by" character varying(36) NOT NULL, "updated_by" character varying(36), "profile_id" character varying(36) NOT NULL, "profile_configuration_id" character varying(36) NOT NULL, CONSTRAINT "UQ_profiles_to_configurations_pair" UNIQUE ("profile_id", "profile_configuration_id"), CONSTRAINT "PK_380f86f0d986d12f6b8906c86fd" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."users" ADD CONSTRAINT "FK_f32b1cb14a9920477bcfd63df2c" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."users" ADD CONSTRAINT "FK_b75c92ef36f432fe68ec300a7d4" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."accounts" ADD CONSTRAINT "FK_6ce484b7743042752cdecc41c99" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."accounts" ADD CONSTRAINT "FK_0dbe5e3689179dacc7c44c46d99" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."accounts" ADD CONSTRAINT "FK_3000dad1da61b29953f07476324" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."assets" ADD CONSTRAINT "FK_dccd1dbe2c036b9ab80876466b7" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."assets" ADD CONSTRAINT "FK_33ccc969d319ef2cb1d7c9eb4d3" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."chats" ADD CONSTRAINT "FK_d3d5c049f59f0f7266900e6adc1" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."chats" ADD CONSTRAINT "FK_527dde285214de9064681188cb5" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profiles" ADD CONSTRAINT "FK_df9e4616cf01cd126786dcddb1a" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profiles" ADD CONSTRAINT "FK_a848ae853075ee4ab0d69f58fa2" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profiles" ADD CONSTRAINT "FK_9e432b7df0d182f8d292902d1a2" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."chats_participants" ADD CONSTRAINT "FK_fadc00553d81a7a1f7271a4ed89" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."chats_participants" ADD CONSTRAINT "FK_0aab09d1a1d52910cbdf97c6d1c" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."chats_participants" ADD CONSTRAINT "FK_68021766bd3dd7f7fb71c3273bc" FOREIGN KEY ("profile_id") REFERENCES "main"."profiles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."chats_participants" ADD CONSTRAINT "FK_1511c4daef0688dfba61bbc2021" FOREIGN KEY ("chat_id") REFERENCES "main"."chats"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts" ADD CONSTRAINT "FK_5e508187fcc1b87d59e3673c766" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts" ADD CONSTRAINT "FK_632ba45f2301a61ca96d6ac2a74" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts" ADD CONSTRAINT "FK_9dbc2524c6f46641f5e7d107da1" FOREIGN KEY ("profile_id") REFERENCES "main"."profiles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."comments" ADD CONSTRAINT "FK_980bfefe00ed11685f325d0bd4c" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."comments" ADD CONSTRAINT "FK_0c865c87e7c7d3274f83b671771" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."comments" ADD CONSTRAINT "FK_259bf9825d9d198608d1b46b0b5" FOREIGN KEY ("post_id") REFERENCES "main"."posts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."comments" ADD CONSTRAINT "FK_6b5b121879fe056a71e8e0915c2" FOREIGN KEY ("profile_id") REFERENCES "main"."profiles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."comments" ADD CONSTRAINT "FK_93ce08bdbea73c0c7ee673ec35a" FOREIGN KEY ("parent_comment_id") REFERENCES "main"."comments"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."comments_likes" ADD CONSTRAINT "FK_87fdb6dc15818b1c5178d3320cb" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."comments_likes" ADD CONSTRAINT "FK_29029678099aef7c8e4b00cd3ad" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."comments_likes" ADD CONSTRAINT "FK_fab744c7db7ccbe1ded65166d73" FOREIGN KEY ("comment_id") REFERENCES "main"."comments"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."comments_likes" ADD CONSTRAINT "FK_1e3f43ccd0f517f3d248b952834" FOREIGN KEY ("profile_id") REFERENCES "main"."profiles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."messages" ADD CONSTRAINT "FK_4d025b3431171ff016586ba81ad" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."messages" ADD CONSTRAINT "FK_bd66b84a312d9bf0e64b2e81902" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."messages" ADD CONSTRAINT "FK_7540635fef1922f0b156b9ef74f" FOREIGN KEY ("chat_id") REFERENCES "main"."chats"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."messages" ADD CONSTRAINT "FK_f027d31c266699d0dae4366252b" FOREIGN KEY ("profile_id") REFERENCES "main"."profiles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."messages" ADD CONSTRAINT "FK_7f87cbb925b1267778a7f4c5d67" FOREIGN KEY ("reply_to_message_id") REFERENCES "main"."messages"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."messages_assets" ADD CONSTRAINT "FK_a29562b77385ce3573cf47ce5b2" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."messages_assets" ADD CONSTRAINT "FK_3cb385c17b260de104cc81398cd" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."messages_assets" ADD CONSTRAINT "FK_d8d48ea4985e94a520b2159f3af" FOREIGN KEY ("message_id") REFERENCES "main"."messages"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."messages_assets" ADD CONSTRAINT "FK_27f4e06be67fbe5888840b5ab39" FOREIGN KEY ("asset_id") REFERENCES "main"."assets"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification"."notifications" ADD CONSTRAINT "FK_19629e8eb1e6023c4c73e661c82" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification"."notifications" ADD CONSTRAINT "FK_e0517903116b233d60423efa296" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification"."notifications" ADD CONSTRAINT "FK_c6d118ccf3e2ec23133552e7770" FOREIGN KEY ("recipient_profile_id") REFERENCES "main"."profiles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts_assets" ADD CONSTRAINT "FK_487941f5f655edddc6874166ea6" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts_assets" ADD CONSTRAINT "FK_fecb822cac17c2af443334ed48b" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts_assets" ADD CONSTRAINT "FK_af7c44cddba02664bdd375707c4" FOREIGN KEY ("post_id") REFERENCES "main"."posts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts_assets" ADD CONSTRAINT "FK_e14e8b24da991d85f9ba90465b8" FOREIGN KEY ("asset_id") REFERENCES "main"."assets"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts_likes" ADD CONSTRAINT "FK_c3308950aabebe521fe88c9ad47" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts_likes" ADD CONSTRAINT "FK_1783d2bf6ceea78827c0c267463" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts_likes" ADD CONSTRAINT "FK_6faf9115f9ab73dd332d218e9ba" FOREIGN KEY ("post_id") REFERENCES "main"."posts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts_likes" ADD CONSTRAINT "FK_87047bfd925f32570f16d9ceec0" FOREIGN KEY ("profile_id") REFERENCES "main"."profiles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profile_configurations" ADD CONSTRAINT "FK_eb57b8e3e3d459deafc58d31582" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profile_configurations" ADD CONSTRAINT "FK_77ac87e3749759976344ea54310" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profiles_follows" ADD CONSTRAINT "FK_08c99c39e9017ed5bedd7f97f68" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profiles_follows" ADD CONSTRAINT "FK_60ebef205b7d70c7103f8ec6e3f" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profiles_follows" ADD CONSTRAINT "FK_722f4fb48096271c96380c6278c" FOREIGN KEY ("follower_profile_id") REFERENCES "main"."profiles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profiles_follows" ADD CONSTRAINT "FK_90bd341302feb51c5eaa57aab32" FOREIGN KEY ("followed_profile_id") REFERENCES "main"."profiles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profiles_to_profiles_configurations" ADD CONSTRAINT "FK_341a105d1178f04c27fc03aaa90" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profiles_to_profiles_configurations" ADD CONSTRAINT "FK_bf4d71b11d1e67c68231cbd3c69" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profiles_to_profiles_configurations" ADD CONSTRAINT "FK_e0bf1c041c3421723e89185d4cd" FOREIGN KEY ("profile_id") REFERENCES "main"."profiles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profiles_to_profiles_configurations" ADD CONSTRAINT "FK_f275d37c953153a7b3f267e67b4" FOREIGN KEY ("profile_configuration_id") REFERENCES "main"."profile_configurations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "main"."profiles_to_profiles_configurations" DROP CONSTRAINT "FK_f275d37c953153a7b3f267e67b4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profiles_to_profiles_configurations" DROP CONSTRAINT "FK_e0bf1c041c3421723e89185d4cd"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profiles_to_profiles_configurations" DROP CONSTRAINT "FK_bf4d71b11d1e67c68231cbd3c69"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profiles_to_profiles_configurations" DROP CONSTRAINT "FK_341a105d1178f04c27fc03aaa90"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profiles_follows" DROP CONSTRAINT "FK_90bd341302feb51c5eaa57aab32"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profiles_follows" DROP CONSTRAINT "FK_722f4fb48096271c96380c6278c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profiles_follows" DROP CONSTRAINT "FK_60ebef205b7d70c7103f8ec6e3f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profiles_follows" DROP CONSTRAINT "FK_08c99c39e9017ed5bedd7f97f68"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profile_configurations" DROP CONSTRAINT "FK_77ac87e3749759976344ea54310"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profile_configurations" DROP CONSTRAINT "FK_eb57b8e3e3d459deafc58d31582"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts_likes" DROP CONSTRAINT "FK_87047bfd925f32570f16d9ceec0"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts_likes" DROP CONSTRAINT "FK_6faf9115f9ab73dd332d218e9ba"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts_likes" DROP CONSTRAINT "FK_1783d2bf6ceea78827c0c267463"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts_likes" DROP CONSTRAINT "FK_c3308950aabebe521fe88c9ad47"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts_assets" DROP CONSTRAINT "FK_e14e8b24da991d85f9ba90465b8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts_assets" DROP CONSTRAINT "FK_af7c44cddba02664bdd375707c4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts_assets" DROP CONSTRAINT "FK_fecb822cac17c2af443334ed48b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts_assets" DROP CONSTRAINT "FK_487941f5f655edddc6874166ea6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification"."notifications" DROP CONSTRAINT "FK_c6d118ccf3e2ec23133552e7770"`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification"."notifications" DROP CONSTRAINT "FK_e0517903116b233d60423efa296"`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification"."notifications" DROP CONSTRAINT "FK_19629e8eb1e6023c4c73e661c82"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."messages_assets" DROP CONSTRAINT "FK_27f4e06be67fbe5888840b5ab39"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."messages_assets" DROP CONSTRAINT "FK_d8d48ea4985e94a520b2159f3af"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."messages_assets" DROP CONSTRAINT "FK_3cb385c17b260de104cc81398cd"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."messages_assets" DROP CONSTRAINT "FK_a29562b77385ce3573cf47ce5b2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."messages" DROP CONSTRAINT "FK_7f87cbb925b1267778a7f4c5d67"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."messages" DROP CONSTRAINT "FK_f027d31c266699d0dae4366252b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."messages" DROP CONSTRAINT "FK_7540635fef1922f0b156b9ef74f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."messages" DROP CONSTRAINT "FK_bd66b84a312d9bf0e64b2e81902"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."messages" DROP CONSTRAINT "FK_4d025b3431171ff016586ba81ad"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."comments_likes" DROP CONSTRAINT "FK_1e3f43ccd0f517f3d248b952834"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."comments_likes" DROP CONSTRAINT "FK_fab744c7db7ccbe1ded65166d73"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."comments_likes" DROP CONSTRAINT "FK_29029678099aef7c8e4b00cd3ad"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."comments_likes" DROP CONSTRAINT "FK_87fdb6dc15818b1c5178d3320cb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."comments" DROP CONSTRAINT "FK_93ce08bdbea73c0c7ee673ec35a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."comments" DROP CONSTRAINT "FK_6b5b121879fe056a71e8e0915c2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."comments" DROP CONSTRAINT "FK_259bf9825d9d198608d1b46b0b5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."comments" DROP CONSTRAINT "FK_0c865c87e7c7d3274f83b671771"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."comments" DROP CONSTRAINT "FK_980bfefe00ed11685f325d0bd4c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts" DROP CONSTRAINT "FK_9dbc2524c6f46641f5e7d107da1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts" DROP CONSTRAINT "FK_632ba45f2301a61ca96d6ac2a74"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."posts" DROP CONSTRAINT "FK_5e508187fcc1b87d59e3673c766"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."chats_participants" DROP CONSTRAINT "FK_1511c4daef0688dfba61bbc2021"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."chats_participants" DROP CONSTRAINT "FK_68021766bd3dd7f7fb71c3273bc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."chats_participants" DROP CONSTRAINT "FK_0aab09d1a1d52910cbdf97c6d1c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."chats_participants" DROP CONSTRAINT "FK_fadc00553d81a7a1f7271a4ed89"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profiles" DROP CONSTRAINT "FK_9e432b7df0d182f8d292902d1a2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profiles" DROP CONSTRAINT "FK_a848ae853075ee4ab0d69f58fa2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."profiles" DROP CONSTRAINT "FK_df9e4616cf01cd126786dcddb1a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."chats" DROP CONSTRAINT "FK_527dde285214de9064681188cb5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."chats" DROP CONSTRAINT "FK_d3d5c049f59f0f7266900e6adc1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."assets" DROP CONSTRAINT "FK_33ccc969d319ef2cb1d7c9eb4d3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "main"."assets" DROP CONSTRAINT "FK_dccd1dbe2c036b9ab80876466b7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."accounts" DROP CONSTRAINT "FK_3000dad1da61b29953f07476324"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."accounts" DROP CONSTRAINT "FK_0dbe5e3689179dacc7c44c46d99"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."accounts" DROP CONSTRAINT "FK_6ce484b7743042752cdecc41c99"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."users" DROP CONSTRAINT "FK_b75c92ef36f432fe68ec300a7d4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."users" DROP CONSTRAINT "FK_f32b1cb14a9920477bcfd63df2c"`,
    );
    await queryRunner.query(
      `DROP TABLE "main"."profiles_to_profiles_configurations"`,
    );
    await queryRunner.query(`DROP TABLE "main"."profiles_follows"`);
    await queryRunner.query(`DROP TABLE "main"."profile_configurations"`);
    await queryRunner.query(`DROP TABLE "main"."posts_likes"`);
    await queryRunner.query(`DROP TABLE "main"."posts_assets"`);
    await queryRunner.query(`DROP TABLE "notification"."notifications"`);
    await queryRunner.query(`DROP TABLE "main"."messages_assets"`);
    await queryRunner.query(`DROP TABLE "main"."messages"`);
    await queryRunner.query(`DROP TABLE "main"."comments_likes"`);
    await queryRunner.query(`DROP TABLE "main"."comments"`);
    await queryRunner.query(`DROP TABLE "main"."posts"`);
    await queryRunner.query(`DROP TABLE "main"."chats_participants"`);
    await queryRunner.query(`DROP TABLE "main"."profiles"`);
    await queryRunner.query(`DROP TABLE "main"."chats"`);
    await queryRunner.query(`DROP TABLE "main"."assets"`);
    await queryRunner.query(`DROP TABLE "auth"."accounts"`);
    await queryRunner.query(`DROP TABLE "auth"."users"`);
  }
}
