import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Проверка Cloudflare Turnstile. Если секрет не задан (локальная разработка),
 * проверка пропускается — капча включается только в бою через env.
 */
@Injectable()
export class TurnstileService {
  private readonly logger = new Logger(TurnstileService.name);
  private readonly secret?: string;

  constructor(private readonly config: ConfigService) {
    this.secret = this.config.get<string>('TURNSTILE_SECRET') || undefined;
  }

  get enabled(): boolean {
    return Boolean(this.secret);
  }

  async verify(token: string | undefined, remoteIp?: string): Promise<void> {
    if (!this.secret) return;

    if (!token) {
      throw new BadRequestException('Подтвердите, что вы не робот');
    }

    const body = new URLSearchParams({ secret: this.secret, response: token });
    if (remoteIp) body.set('remoteip', remoteIp);

    let success = false;
    try {
      const response = await fetch(
        'https://challenges.cloudflare.com/turnstile/v0/siteverify',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body,
        },
      );
      const data = (await response.json()) as { success?: boolean };
      success = data.success === true;
    } catch (error) {
      this.logger.warn(
        `Turnstile недоступен: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    if (!success) {
      throw new BadRequestException('Не удалось пройти проверку капчи');
    }
  }
}
