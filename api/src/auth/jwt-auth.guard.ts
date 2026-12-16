import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { type Request } from 'express';
import { type RequestWithUser } from './current-user.decorator';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const token = this.extractToken(request);
    if (!token) throw new UnauthorizedException('Sessão ausente.');

    try {
      const decoded = this.jwtService.verify<{
        sub?: string;
        email?: string;
        purpose?: string;
      }>(token, { algorithms: ['HS256'] });
      // Previous session tokens had no purpose claim. Access links always use a separate purpose and audience.
      if (
        typeof decoded.sub === 'string' &&
        decoded.sub &&
        typeof decoded.email === 'string' &&
        (decoded.purpose === undefined || decoded.purpose === 'session')
      ) {
        request.user = {
          id: decoded.sub,
          email: decoded.email,
          sessionToken: token,
        };
        return true;
      }
    } catch {
      throw new UnauthorizedException('Sessão inválida.');
    }
    throw new UnauthorizedException('Sessão inválida.');
  }

  private extractToken(request: Request): string | undefined {
    const [type, header] = request.headers.authorization?.split(' ') ?? [];
    const cookie: unknown = request.cookies?.session_token;
    return (
      (type === 'Bearer' && header) ||
      (typeof cookie === 'string' ? cookie : undefined)
    );
  }
}
