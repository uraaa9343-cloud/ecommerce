import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

@Injectable()
export class RolesGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context
      .switchToHttp()
      .getRequest<{ headers: Record<string, string> }>();
    if (request.headers['x-user-role'] !== 'admin') {
      throw new ForbiddenException('Akses ditolak: hanya admin');
    }
    return true;
  }
}
