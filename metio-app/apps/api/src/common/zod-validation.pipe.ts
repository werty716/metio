import {
  ArgumentMetadata,
  BadRequestException,
  PipeTransform,
} from '@nestjs/common';
import { ZodError, type ZodSchema } from 'zod';

/**
 * Валидирует тело запроса zod-схемой и возвращает уже разобранное значение.
 * Ошибки отдаём в едином формате с перечнем проблемных полей.
 */
export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly schema: ZodSchema) {}

  transform(value: unknown, _metadata: ArgumentMetadata) {
    const result = this.schema.safeParse(value);

    if (!result.success) {
      const error = result.error as ZodError;
      const first = error.issues[0];

      throw new BadRequestException({
        message: first?.message ?? 'Некорректные данные',
        issues: error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      });
    }

    return result.data;
  }
}
