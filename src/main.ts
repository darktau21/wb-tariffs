import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from 'nestjs-pino';
import { AppConfigService } from './config/config.service';
import { BULL_BOARD_ROUTE } from './common/const';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  const logger = app.get(Logger);

  const configService = app.get<AppConfigService>(AppConfigService);
  const port = configService.get('APP_PORT');

  await app.listen(port);
  logger.log(`Server is running on port ${configService.get('APP_PORT')}`);

  if (configService.get('NODE_ENV') === 'development') {
    logger.log(
      `Bull Board is running on http://localhost:${port}/${BULL_BOARD_ROUTE}`,
    );
  }
}
bootstrap();
