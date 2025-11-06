export interface ISaveStrategy<TInput = unknown> {
  readonly name: string;
  save(data: TInput): Promise<void> | void;
}
