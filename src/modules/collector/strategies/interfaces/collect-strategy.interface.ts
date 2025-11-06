export interface ICollectStrategy<TInput = unknown, TOutput = unknown> {
  readonly name: string;
  collect(input: TInput): Promise<TOutput> | TOutput;
}
