export interface IProcessStrategy<TInput = unknown, TOutput = unknown> {
  readonly name: string;
  process(data: TInput): Promise<TOutput> | TOutput;
}
