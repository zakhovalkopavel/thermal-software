import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import { dirname, join } from 'path';
import { Repository } from 'typeorm';
import { CMS_PATHS } from '../../cms/constants/cms-paths.constants';
import { AdminUser } from '../../cms/entities/admin-user.entity';
import { AUTH_CONSTANTS } from '../constants/auth.constants';

@Injectable()
export class AdminBootstrapService implements OnModuleInit {
  private readonly logger = new Logger(AdminBootstrapService.name);

  constructor(
    @InjectRepository(AdminUser)
    private readonly adminUserRepository: Repository<AdminUser>,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.ensureSingletonAdmin();
    await this.ensureSingletonIndex();
  }

  private async ensureSingletonAdmin(): Promise<void> {
    const users = await this.adminUserRepository.find({
      order: { updatedAt: 'DESC', createdAt: 'ASC' },
    });
    if (users.length === 0) {
      await this.createInitialAdmin();
      return;
    }
    const keep = await this.pickCanonicalAdmin(users);
    const extras = users.filter((user) => user.id !== keep.id);
    if (extras.length > 0) {
      await this.adminUserRepository.remove(extras);
      this.logger.warn(
        `Removed ${extras.length} extra admin_user row(s); login and password change now use one account`,
      );
    }
    if (!keep.singleton) {
      keep.singleton = AUTH_CONSTANTS.ADMIN_SINGLETON;
      await this.adminUserRepository.save(keep);
    }
  }

  private async pickCanonicalAdmin(users: AdminUser[]): Promise<AdminUser> {
    const fromEnv = this.readEnvPassword();
    if (fromEnv) {
      for (const user of users) {
        if (await bcrypt.compare(fromEnv, user.passwordHash)) {
          return user;
        }
      }
    }
    return users[0];
  }

  private async createInitialAdmin(): Promise<void> {
    const password = this.readEnvPassword() ?? this.generatePassword();
    const passwordHash = await bcrypt.hash(
      password,
      AUTH_CONSTANTS.BCRYPT_ROUNDS,
    );
    await this.adminUserRepository.save(
      this.adminUserRepository.create({
        passwordHash,
        singleton: AUTH_CONSTANTS.ADMIN_SINGLETON,
      }),
    );
    await this.persistPasswordReport(password);
    this.logger.warn(
      `Initial admin password created. Change it in /admin after login. Password also written to ${CMS_PATHS.ADMIN_PASSWORD_REPORT}`,
    );
    this.logger.warn(`INITIAL_ADMIN_PASSWORD=${password}`);
  }

  private async ensureSingletonIndex(): Promise<void> {
    await this.adminUserRepository.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "${AUTH_CONSTANTS.ADMIN_SINGLETON_INDEX}"
      ON "admin_user" ("singleton")
    `);
  }

  private readEnvPassword(): string | null {
    const fromEnv = this.config.get<string>(AUTH_CONSTANTS.ADMIN_PASSWORD_ENV);
    if (fromEnv && fromEnv.trim().length >= AUTH_CONSTANTS.PASSWORD_MIN_LENGTH) {
      return fromEnv.trim();
    }
    return null;
  }

  private generatePassword(): string {
    return randomBytes(18).toString('base64url');
  }

  private async persistPasswordReport(password: string): Promise<void> {
    const candidates = [
      join(process.cwd(), CMS_PATHS.ADMIN_PASSWORD_REPORT),
      join('/app', CMS_PATHS.ADMIN_PASSWORD_REPORT),
      join(process.cwd(), '..', CMS_PATHS.ADMIN_PASSWORD_REPORT),
    ];
    for (const target of candidates) {
      try {
        await mkdir(dirname(target), { recursive: true });
        await writeFile(
          target,
          `Generated at ${new Date().toISOString()}\nINITIAL_ADMIN_PASSWORD=${password}\n`,
          { mode: 0o600 },
        );
        this.logger.log(`Wrote initial admin password to ${target}`);
        return;
      } catch {
        // try next candidate
      }
    }
  }
}
