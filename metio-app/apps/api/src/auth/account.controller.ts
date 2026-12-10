import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import {
  CurrentSessionId,
  CurrentUser,
} from './current-user.decorator';
import type { AuthUser } from './auth.types';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { updateProfileSchema, type UpdateProfileInput } from './dto';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller()
@UseGuards(JwtAuthGuard)
export class AccountController {
  constructor(private readonly auth: AuthService) {}

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.id);
  }

  @Patch('me')
  updateMe(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(updateProfileSchema)) body: UpdateProfileInput,
  ) {
    return this.auth.updateProfile(user.id, body);
  }

  @Get('me/sessions')
  sessions(
    @CurrentUser() user: AuthUser,
    @CurrentSessionId() sessionId: string | undefined,
  ) {
    return this.auth.listSessions(user.id, sessionId);
  }

  @Delete('me/sessions/:sessionId')
  @HttpCode(204)
  async revokeSession(
    @CurrentUser() user: AuthUser,
    @Param('sessionId') sessionId: string,
  ) {
    await this.auth.revokeSession(user.id, sessionId);
  }

  @Get('users/search')
  search(@CurrentUser() user: AuthUser, @Query('q') q?: string) {
    return this.auth.searchUsers(user.id, q ?? '');
  }
}
