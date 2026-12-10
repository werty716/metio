import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { type Transporter } from 'nodemailer';

interface MailPayload {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/**
 * Отправляет письма через SMTP (Mailpit локально). Если SMTP не настроен,
 * письмо печатается в лог — этого достаточно для локальной разработки.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null;
  private readonly from: string;

  constructor(private readonly config: ConfigService) {
    const host = this.config.get<string>('SMTP_HOST');
    const port = Number(this.config.get('SMTP_PORT') ?? 1025);
    const user = this.config.get<string>('SMTP_USER');
    const pass = this.config.get<string>('SMTP_PASS');

    this.from = this.config.get('MAIL_FROM') ?? 'metio <no-reply@metio.local>';

    this.transporter = host
      ? nodemailer.createTransport({
          host,
          port,
          secure: port === 465,
          auth: user ? { user, pass } : undefined,
        })
      : null;
  }

  private async send(payload: MailPayload): Promise<void> {
    if (!this.transporter) {
      this.logger.log(
        `[mail:console] to=${payload.to} subject="${payload.subject}"\n${payload.text}`,
      );
      return;
    }

    await this.transporter.sendMail({ from: this.from, ...payload });
  }

  async sendVerificationEmail(
    to: string,
    displayName: string,
    token: string,
  ): Promise<string> {
    const link = this.buildLink('/verify-email', token);

    await this.send({
      to,
      subject: 'Подтвердите email в metio',
      text: `${displayName}, здравствуйте!\n\nПодтвердите адрес: ${link}\n\nСсылка действует 24 часа.`,
      html: `<p>${escapeHtml(displayName)}, здравствуйте!</p><p><a href="${link}">Подтвердить email</a></p><p>Ссылка действует 24 часа.</p>`,
    });

    return link;
  }

  async sendPasswordResetEmail(
    to: string,
    displayName: string,
    token: string,
  ): Promise<string> {
    const link = this.buildLink('/reset-password', token);

    await this.send({
      to,
      subject: 'Сброс пароля в metio',
      text: `${displayName}, здравствуйте!\n\nСбросить пароль: ${link}\n\nСсылка действует 1 час. Если вы не запрашивали сброс, просто игнорируйте письмо.`,
      html: `<p>${escapeHtml(displayName)}, здравствуйте!</p><p><a href="${link}">Сбросить пароль</a></p><p>Ссылка действует 1 час. Если вы не запрашивали сброс, просто игнорируйте письмо.</p>`,
    });

    return link;
  }

  private buildLink(path: string, token: string): string {
    const base = (
      this.config.get('APP_URL') ?? 'http://localhost:5173'
    ).replace(/\/$/, '');
    return `${base}${path}?token=${encodeURIComponent(token)}`;
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
