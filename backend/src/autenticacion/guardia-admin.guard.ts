import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

/**
 * Se usa DESPUÉS de GuardiaSesion: @UseGuards(GuardiaSesion, GuardiaAdmin).
 * GuardiaSesion ya dejó el usuario en peticion.usuario (con el rol leído de la
 * base de datos), así que aquí solo se revisa ese rol.
 */
@Injectable()
export class GuardiaAdmin implements CanActivate {
  canActivate(contexto: ExecutionContext) {
    const peticion = contexto.switchToHttp().getRequest();
    if (peticion.usuario?.rol !== 'ADMIN') {
      throw new ForbiddenException('Solo el administrador puede hacer esto');
    }
    return true;
  }
}