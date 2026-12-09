import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<T>(err: unknown, user: T | false): T {
    if (err || !user) throw new UnauthorizedException('Token tidak valid atau sudah kedaluwarsa');
    return user;
  }
}