import { Expose } from 'class-transformer';

@Expose()
export class ExposeAllDto {
  [key: string]: unknown;

  constructor(data: unknown) {
    Object.assign(this, data);
    this.exposeNestedObjects(this as Record<string, unknown>);
  }

  private exposeNestedObjects(obj: Record<string, unknown>) {
    for (const key of Object.keys(obj)) {
      const value = obj[key];
      if (
        typeof value === 'object' &&
        value !== null &&
        !Array.isArray(value)
      ) {
        const transformed = new ExposeAllDto(value as Record<string, unknown>);
        obj[key] = transformed;
        this.exposeNestedObjects(transformed as Record<string, unknown>);
      }
    }
  }
}
