import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ICollectStrategy } from '../strategies/interfaces/collect-strategy.interface';
import { IProcessStrategy } from '../strategies/interfaces/process-strategy.interface';
import { ISaveStrategy } from '../strategies/interfaces/save-strategy.interface';

@Injectable()
export class StrategyRegistry implements OnModuleInit {
  private readonly logger = new Logger(StrategyRegistry.name);
  private readonly collectStrategies = new Map<string, ICollectStrategy>();
  private readonly processStrategies = new Map<string, IProcessStrategy>();
  private readonly saveStrategies = new Map<string, ISaveStrategy>();

  onModuleInit() {
    this.logger.log('Strategy registry initialized');
  }

  registerCollectStrategy(strategy: ICollectStrategy): void {
    if (this.collectStrategies.has(strategy.name)) {
      throw new Error(
        `Collect strategy with name "${strategy.name}" already registered`,
      );
    }
    this.collectStrategies.set(strategy.name, strategy);
    this.logger.log(`Registered collect strategy: ${strategy.name}`);
  }

  registerProcessStrategy(strategy: IProcessStrategy): void {
    if (this.processStrategies.has(strategy.name)) {
      throw new Error(
        `Process strategy with name "${strategy.name}" already registered`,
      );
    }
    this.processStrategies.set(strategy.name, strategy);
    this.logger.log(`Registered process strategy: ${strategy.name}`);
  }

  registerSaveStrategy(strategy: ISaveStrategy): void {
    if (this.saveStrategies.has(strategy.name)) {
      throw new Error(
        `Save strategy with name "${strategy.name}" already registered`,
      );
    }
    this.saveStrategies.set(strategy.name, strategy);
    this.logger.log(`Registered save strategy: ${strategy.name}`);
  }

  getCollectStrategy(name: string): ICollectStrategy {
    const strategy = this.collectStrategies.get(name);
    if (!strategy) {
      throw new Error(`Collect strategy "${name}" not found`);
    }
    return strategy;
  }

  getProcessStrategy(name: string): IProcessStrategy {
    const strategy = this.processStrategies.get(name);
    if (!strategy) {
      throw new Error(`Process strategy "${name}" not found`);
    }
    return strategy;
  }

  getSaveStrategy(name: string): ISaveStrategy {
    const strategy = this.saveStrategies.get(name);
    if (!strategy) {
      throw new Error(`Save strategy "${name}" not found`);
    }
    return strategy;
  }

  listCollectStrategies(): string[] {
    return Array.from(this.collectStrategies.keys());
  }

  listProcessStrategies(): string[] {
    return Array.from(this.processStrategies.keys());
  }

  listSaveStrategies(): string[] {
    return Array.from(this.saveStrategies.keys());
  }
}
