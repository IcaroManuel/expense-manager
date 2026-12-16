import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { type Request } from 'express';

export interface RequestWithUser extends Request {
  user?: { id: string; email: string; sessionToken: string };
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<RequestWithUser>();
    if (!request.user) throw new UnauthorizedException('Sessão ausente.');
    return request.user;
  },
);
