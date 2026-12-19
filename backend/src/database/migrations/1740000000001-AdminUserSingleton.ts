import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminUserSingleton1740000000001 implements MigrationInterface {
  name = 'AdminUserSingleton1740000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "admin_user"
      ADD COLUMN IF NOT EXISTS "singleton" boolean NOT NULL DEFAULT true
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "UQ_admin_user_singleton"`,
    );
    await queryRunner.query(`
      ALTER TABLE "admin_user" DROP COLUMN IF EXISTS "singleton"
    `);
  }
}
