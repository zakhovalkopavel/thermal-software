import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AUTH_CONSTANTS } from '../../../../src/modules/auth/constants/auth.constants';
import { AuthService } from '../../../../src/modules/auth/services/auth.service';

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

describe('AuthService', () => {
  const repository = {
    findOne: jest.fn(),
    save: jest.fn(),
  };
  const jwtService = {
    signAsync: jest.fn(async (payload: { typ?: string }) =>
      payload.typ === AUTH_CONSTANTS.REFRESH_TOKEN_TYPE
        ? 'refresh-token'
        : 'access-token',
    ),
    verifyAsync: jest.fn(),
  };
  const config = {
    get: jest.fn((key: string) =>
      key === AUTH_CONSTANTS.JWT_REFRESH_EXPIRES_ENV ? '7d' : undefined,
    ),
    getOrThrow: jest.fn((key: string) => {
      if (key === AUTH_CONSTANTS.JWT_REFRESH_SECRET_ENV) {
        return 'refresh-secret';
      }
      throw new Error(`missing ${key}`);
    }),
  };
  const service = new AuthService(
    repository as never,
    jwtService as never,
    config as never,
  );
  const admin = { id: 'admin-1', passwordHash: 'hash', singleton: true };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns access and refresh tokens for valid password', async () => {
    repository.findOne.mockResolvedValue(admin);
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    const result = await service.login('password12');
    expect(result).toEqual({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });
    expect(repository.findOne).toHaveBeenCalledWith({
      where: { singleton: AUTH_CONSTANTS.ADMIN_SINGLETON },
    });
    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: 'admin-1',
      role: 'admin',
    });
    expect(jwtService.signAsync).toHaveBeenCalledWith(
      {
        sub: 'admin-1',
        role: 'admin',
        typ: AUTH_CONSTANTS.REFRESH_TOKEN_TYPE,
      },
      {
        secret: 'refresh-secret',
        expiresIn: '7d',
      },
    );
  });

  it('rejects invalid password', async () => {
    repository.findOne.mockResolvedValue(admin);
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);
    await expect(service.login('wrong-password')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects login when no admin user exists', async () => {
    repository.findOne.mockResolvedValue(null);
    await expect(service.login('password12')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rotates tokens for a valid refresh token', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      sub: 'admin-1',
      role: 'admin',
      typ: AUTH_CONSTANTS.REFRESH_TOKEN_TYPE,
    });
    repository.findOne.mockResolvedValue(admin);
    const result = await service.refresh('refresh-token');
    expect(result).toEqual({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });
    expect(jwtService.verifyAsync).toHaveBeenCalledWith('refresh-token', {
      secret: 'refresh-secret',
    });
  });

  it('rejects a refresh token with the wrong type claim', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      sub: 'admin-1',
      role: 'admin',
      typ: 'access',
    });
    await expect(service.refresh('bad-token')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(repository.findOne).not.toHaveBeenCalled();
  });

  it('rejects an invalid refresh token', async () => {
    jwtService.verifyAsync.mockRejectedValue(new Error('jwt expired'));
    await expect(service.refresh('expired-token')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects refresh when the admin user no longer exists', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      sub: 'admin-1',
      role: 'admin',
      typ: AUTH_CONSTANTS.REFRESH_TOKEN_TYPE,
    });
    repository.findOne.mockResolvedValue(null);
    await expect(service.refresh('refresh-token')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('saves a new hash when the current password matches', async () => {
    repository.findOne.mockResolvedValue({ ...admin });
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    (bcrypt.hash as jest.Mock).mockResolvedValue('new-hash');
    await service.changePassword(admin as never, {
      currentPassword: 'password12',
      newPassword: 'password34',
    });
    expect(repository.save).toHaveBeenCalledWith(
      expect.objectContaining({ passwordHash: 'new-hash' }),
    );
  });

  it('rejects a wrong current password without signing the user out', async () => {
    repository.findOne.mockResolvedValue({ ...admin });
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);
    await expect(
      service.changePassword(admin as never, {
        currentPassword: 'wrong-password',
        newPassword: 'password34',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('rejects a new password that matches the current password', async () => {
    repository.findOne.mockResolvedValue({ ...admin });
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    await expect(
      service.changePassword(admin as never, {
        currentPassword: 'password12',
        newPassword: 'password12',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repository.save).not.toHaveBeenCalled();
  });
});
