import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { knex, Knex } from 'knex';
import { join } from 'path';
import { AppConfigService } from '~/config/config.service';
import './schema'; // Импортируем типы схемы для автодополнения

@Injectable()
export class KnexService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KnexService.name);
  public readonly knex: Knex;

  constructor(private readonly configService: AppConfigService) {
    const migrationsDirectory = join(__dirname, 'migrations');

    this.knex = knex({
      client: 'pg',
      connection: {
        host: this.configService.get('DB_HOST'),
        port: this.configService.get('DB_PORT'),
        database: this.configService.get('DB_NAME'),
        user: this.configService.get('DB_USER'),
        password: this.configService.get('DB_PASSWORD'),
        ssl:
          this.configService.get('NODE_ENV') === 'production'
            ? { rejectUnauthorized: false }
            : false,
      },
      migrations: {
        directory: migrationsDirectory,
        extension: 'ts',
      },
      pool: {
        min: 2,
        max: 10,
        acquireTimeoutMillis: 30000,
        idleTimeoutMillis: 30000,
      },
      debug: this.configService.get('NODE_ENV') === 'development',
    });

    this.logger.log('Knex initialized');
  }

  async onModuleInit() {
    try {
      this.logger.log('Running database migrations...');
      await this.knex.migrate.latest();
      this.logger.log('Database migrations completed');
    } catch (error) {
      this.logger.error('Failed to run database migrations', error);
      throw error;
    }
  }

  async onModuleDestroy() {
    await this.knex.destroy();
    this.logger.log('Knex connection closed');
  }

  async healthCheck(): Promise<boolean> {
    try {
      await this.knex.raw('SELECT 1');
      return true;
    } catch (error) {
      this.logger.error('Database health check failed', error);
      return false;
    }
  }
}
