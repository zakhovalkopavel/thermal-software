import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { AdminUser } from '../../cms/entities/admin-user.entity';
import { AUTH_CONSTANTS } from '../constants/auth.constants';
import { ChangePasswordDto } from '../dto/change-password.dto';
import { LoginResponseDto } from '../dto/login-response.dto';
import type { JwtPayload } from '../types/jwt-payload.type';
import type { JwtRefreshPayload } from '../types/jwt-refresh-payload.type';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(AdminUser)
    private readonly adminUserRepository: Repository<AdminUser>,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(password: string): Promise<LoginResponseDto> {
    const user = await this.findCanonicalAdmin();
    if (!user) {
      throw new UnauthorizedException('Admin user is not configured');
    }
    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      throw new UnauthorizedException('Invalid password');
    }
    return this.issueTokenPair(user.id);
  }

  async refresh(refreshToken: string): Promise<LoginResponseDto> {
    const payload = await this.verifyRefreshToken(refreshToken);
    const user = await this.adminUserRepository.findOne({
      where: { id: payload.sub },
    });
    if (!user || payload.role !== 'admin') {
      throw new UnauthorizedException();
    }
    return this.issueTokenPair(user.id);
  }

  async changePassword(
    user: AdminUser,
    dto: ChangePasswordDto,
  ): Promise<void> {
    const current = await this.adminUserRepository.findOne({
      where: { id: user.id },
    });
    if (!current) {
      throw new UnauthorizedException();
    }
    const matches = await bcrypt.compare(
      dto.currentPassword,
      current.passwordHash,
    );
    if (!matches) {
      throw new BadRequestException('Current password is incorrect');
    }
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'New password must differ from the current password',
      );
    }
    current.passwordHash = await bcrypt.hash(
      dto.newPassword,
      AUTH_CONSTANTS.BCRYPT_ROUNDS,
    );
    await this.adminUserRepository.save(current);
  }

  private async issueTokenPair(userId: string): Promise<LoginResponseDto> {
    const accessPayload: JwtPayload = { sub: userId, role: 'admin' };
    const refreshPayload: JwtRefreshPayload = {
      sub: userId,
      role: 'admin',
      typ: AUTH_CONSTANTS.REFRESH_TOKEN_TYPE,
    };
    const refreshExpiresIn =
      this.config.get<string>(AUTH_CONSTANTS.JWT_REFRESH_EXPIRES_ENV) ||
      AUTH_CONSTANTS.DEFAULT_REFRESH_EXPIRES_IN;
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload),
      this.jwtService.signAsync(refreshPayload, {
        secret: this.config.getOrThrow<string>(
          AUTH_CONSTANTS.JWT_REFRESH_SECRET_ENV,
        ),
        expiresIn: refreshExpiresIn as
          | `${number}m`
          | `${number}s`
          | `${number}h`
          | `${number}d`,
      }),
    ]);
    return { accessToken, refreshToken };
  }

  private async verifyRefreshToken(
    refreshToken: string,
  ): Promise<JwtRefreshPayload> {
    try {
      const payload = await this.jwtService.verifyAsync<JwtRefreshPayload>(
        refreshToken,
        {
          secret: this.config.getOrThrow<string>(
            AUTH_CONSTANTS.JWT_REFRESH_SECRET_ENV,
          ),
        },
      );
      if (payload.typ !== AUTH_CONSTANTS.REFRESH_TOKEN_TYPE) {
        throw new UnauthorizedException();
      }
      return payload;
    } catch {
      throw new UnauthorizedException();
    }
  }

  private async findCanonicalAdmin(): Promise<AdminUser | null> {
    return this.adminUserRepository.findOne({
      where: { singleton: AUTH_CONSTANTS.ADMIN_SINGLETON },
    });
  }
}
