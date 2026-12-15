import { Logger } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { mkdir, writeFile } from 'fs/promises';
import { AUTH_CONSTANTS } from '../../../../src/modules/auth/constants/auth.constants';
import { AdminBootstrapService } from '../../../../src/modules/auth/services/admin-bootstrap.service';

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

jest.mock('fs/promises', () => ({
  mkdir: jest.fn(),
  writeFile: jest.fn(),
}));

describe('AdminBootstrapService', () => {
  const repository = {
    find: jest.fn(),
    save: jest.fn(async (value) => value),
    create: jest.fn((value) => value),
    remove: jest.fn(),
    query: jest.fn(),
  };
  const config = {
    get: jest.fn(),
  };
  const service = new AdminBootstrapService(
    repository as never,
    config as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    repository.query.mockResolvedValue(undefined);
    (mkdir as jest.Mock).mockResolvedValue(undefined);
    (writeFile as jest.Mock).mockResolvedValue(undefined);
  });

  it('creates the singleton admin when the table is empty', async () => {
    repository.find.mockResolvedValue([]);
    config.get.mockReturnValue('password12');
    (bcrypt.hash as jest.Mock).mockResolvedValue('hash');
    await service.onModuleInit();
    expect(repository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        passwordHash: 'hash',
        singleton: AUTH_CONSTANTS.ADMIN_SINGLETON,
      }),
    );
    expect(writeFile).toHaveBeenCalled();
    expect(repository.query).toHaveBeenCalled();
  });

  it('keeps the row that still matches ADMIN_PASSWORD and deletes extras', async () => {
    const envMatch = {
      id: 'keep-env',
      passwordHash: 'env-hash',
      singleton: true,
    };
    const changed = {
      id: 'changed',
      passwordHash: 'changed-hash',
      singleton: true,
    };
    repository.find.mockResolvedValue([changed, envMatch]);
    config.get.mockReturnValue('password12');
    (bcrypt.compare as jest.Mock).mockImplementation(
      async (_password: string, hash: string) => hash === 'env-hash',
    );
    await service.onModuleInit();
    expect(repository.remove).toHaveBeenCalledWith([changed]);
  });

  it('keeps the most recently updated row when ADMIN_PASSWORD matches none', async () => {
    const newest = {
      id: 'newest',
      passwordHash: 'new-hash',
      singleton: true,
    };
    const oldest = {
      id: 'oldest',
      passwordHash: 'old-hash',
      singleton: true,
    };
    repository.find.mockResolvedValue([newest, oldest]);
    config.get.mockReturnValue('password12');
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);
    await service.onModuleInit();
    expect(repository.remove).toHaveBeenCalledWith([oldest]);
  });

  it('does not delete rows when a single admin already exists', async () => {
    repository.find.mockResolvedValue([
      { id: 'only', passwordHash: 'hash', singleton: true },
    ]);
    await service.onModuleInit();
    expect(repository.remove).not.toHaveBeenCalled();
    expect(repository.save).not.toHaveBeenCalled();
  });
});
