import { Injectable, Logger } from '@nestjs/common';
import { ICollectStrategy } from '../interfaces/collect-strategy.interface';
import { WbApiService } from '~/infrastructure/wb-api/wb-api.service';
import { BoxTarrifs } from '~/infrastructure/wb-api/schema/box-tarrifs.schema';
import { WB_BOX_TARIFFS_COLLECT_STRATEGY_NAME } from '../../configs/wb-box-tariffs.const';

@Injectable()
export class WbBoxTariffsCollectStrategy
  implements ICollectStrategy<void, BoxTarrifs>
{
  readonly name = WB_BOX_TARIFFS_COLLECT_STRATEGY_NAME;
  private readonly logger = new Logger(WbBoxTariffsCollectStrategy.name);

  constructor(private readonly wbApiService: WbApiService) {}

  async collect(): Promise<BoxTarrifs> {
    this.logger.log(`Collecting WB box tariffs`);

    const tariffs = await this.wbApiService.getBoxTarrifs(new Date());

    this.logger.log(`Successfully collected WB box tariffs`);

    return tariffs;
  }
}
