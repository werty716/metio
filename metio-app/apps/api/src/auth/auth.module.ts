import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AccountController } from './account.controller';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { MailService } from './mail.service';
import { TokenService } from './token.service';
import { TurnstileService } from './turnstile.service';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_ACCESS_SECRET');
        const ttlSeconds = Number(config.get('JWT_ACCESS_TTL') ?? 900);

        if (!secret && config.get('NODE_ENV') === 'production') {
          throw new Error('JWT_ACCESS_SECRET обязателен в production');
        }

        return {
          secret: secret ?? 'metio-dev-secret-change-me',
          signOptions: { expiresIn: ttlSeconds },
        };
      },
    }),
  ],
  controllers: [AuthController, AccountController],
  providers: [
    AuthService,
    TokenService,
    MailService,
    TurnstileService,
    JwtAuthGuard,
  ],
  exports: [AuthService, TokenService, JwtAuthGuard, JwtModule],
})
export class AuthModule {}
