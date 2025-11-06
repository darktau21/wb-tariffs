import z from 'zod';

export const SuccessResponseSchema = <T extends z.ZodType>(data: T) =>
  z.object({
    response: z.object({
      data,
    }),
  });
