import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { AppConfigService } from '~/config/config.service';
import { RequestOptions, WB_API_FETCHER, WbApiFetcher } from './wb-api.fetcher';
import z from 'zod';
import { BoxTarrifsSchema } from './schema/box-tarrifs.schema';

// const RETRIES_COUNT = 3;
// const RETRY_BASE_TIMEOUT = 5_000;
// const RETRY_MAX_TIMEOUT = 60_000;

@Injectable()
export class WbApiService implements OnModuleInit {
  private readonly logger = new Logger(WbApiService.name);
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(
    private readonly configService: AppConfigService,
    @Inject(WB_API_FETCHER) private readonly fetcher: WbApiFetcher,
  ) {
    this.baseUrl = this.configService.get('WB_API_URL');
    this.apiKey = this.configService.get('WB_API_KEY');
  }

  async getBoxTarrifs(date: string | Date) {
    const formattedDate = this.formatDate(date);
    const result = await this.fetch('/api/v1/tariffs/box', BoxTarrifsSchema, {
      query: {
        date: formattedDate,
      },
    });
    return result.data;
  }

  async ping() {
    this.logger.log('Pinging WB API...');
    const { response } = await this.fetch('/ping');
    if (!response.ok) {
      throw new Error(`WB API ping failed: ${response.status}`);
    }
    this.logger.log(`WB API ping successful: ${response.status}`);
    return response;
  }

  async onModuleInit() {
    await this.ping();
  }

  private async fetch<T extends z.ZodType>(
    url: string,
    schema?: T,
    options: RequestOptions = {},
  ): Promise<{ response: Response; data: z.output<T> }> {
    const fullUrl = new URL(url, this.baseUrl);
    const query = options.query || {};

    for (const [key, value] of Object.entries(query)) {
      fullUrl.searchParams.set(key, value);
    }

    const response = await this.fetcher(fullUrl.toString(), {
      ...options,
      headers: {
        ...options.headers,
        Authorization: this.apiKey,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`WB API fetch failed: ${response.status}`, {
        cause: response,
      });
    }

    const data: unknown = await response.json();

    if (schema) {
      const result = schema.safeParse(data);
      if (!result.success) {
        throw new Error(`WB API validation failed: ${result.error.message}`, {
          cause: result.error,
        });
      }
      return { response, data: result.data };
    }

    return { response, data: data as z.output<T> };
  }

  private formatDate(date: string | Date): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Всё же пусть ретрай будет на уровне джобы, а не сервиса
  // private async fetchWithRetry(
  //   url: string,
  //   options: RequestInit = {},
  //   attempt = 0,
  // ): Promise<Response> {
  //   try {
  //     const response = await this.fetcher(url, options);
  //     console.log(response.ok);
  //     if (
  //       !response.ok &&
  //       this.shouldRetry(response.status) &&
  //       attempt < RETRIES_COUNT
  //     ) {
  //       throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  //     }

  //     return response;
  //   } catch (error) {
  //     if (attempt >= RETRIES_COUNT) {
  //       this.logger.error(
  //         `Failed to fetch ${url} after ${attempt + 1} attempts`,
  //         error,
  //       );
  //       throw error;
  //     }

  //     const delay = this.calculateBackoff(attempt);
  //     this.logger.warn(
  //       `Fetch failed for ${url}, retrying in ${delay}ms (attempt ${attempt + 1}/${RETRIES_COUNT})`,
  //     );

  //     await this.sleep(delay);
  //     return this.fetchWithRetry(url, options, attempt + 1);
  //   }
  // }

  // private shouldRetry(status: number): boolean {
  //   return status === 429 || status >= 500;
  // }

  // private calculateBackoff(attempt: number): number {
  //   const exponentialDelay = RETRY_BASE_TIMEOUT * Math.pow(2, attempt);
  //   const jitter = Math.random() * 1000;
  //   return Math.min(exponentialDelay + jitter, RETRY_MAX_TIMEOUT);
  // }

  // private sleep(ms: number): Promise<void> {
  //   return new Promise((resolve) => setTimeout(resolve, ms));
  // }
}
