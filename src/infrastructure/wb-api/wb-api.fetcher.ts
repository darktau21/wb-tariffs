export const WB_API_FETCHER = Symbol('WB_API_FETCHER');

export type RequestOptions = RequestInit & {
  query?: Record<string, string>;
};

export type WbApiFetcher = (
  url: string,
  options: RequestOptions,
) => Promise<Response>;
