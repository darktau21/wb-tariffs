import { Controller, Post, Body, Get } from '@nestjs/common';
import { CollectorService } from './collector.service';
import { ExposeAllDto } from '~/common/dto/expose-all.dto';

@Controller('collector')
export class CollectorController {
  constructor(private readonly collectorService: CollectorService) {}

  @Post('wb-box-tariffs')
  async startWbBoxTariffsPipeline() {
    const pipelineId = await this.collectorService.startPipeline(
      'WB_BOX_TARIFFS',
      new Date(),
    );

    return new ExposeAllDto({
      success: true,
      pipelineId,
      message: 'Pipeline started successfully',
    });
  }

  @Get('pipelines')
  listPipelines() {
    return new ExposeAllDto({
      pipelines: this.collectorService.listPipelines(),
    });
  }
}
