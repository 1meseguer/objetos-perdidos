import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { BaseDatosService } from '../base-datos/base-datos.service';

/**
 * Una "guardia" decide si una petición puede entrar a una ruta.
 * Esta exige el encabezado "Authorization: Bearer <token>", comprueba que el
 * token sea válido y que la cuenta siga existiendo. Deja los datos del usuario
 * en peticion.usuario para que los use el controlador.
 */
@Injectable()
export class GuardiaSesion implements CanActivate {
  constructor(private jwt: JwtService, private baseDatos: BaseDatosService) {}

  async canActivate(contexto: ExecutionContext) {
    const peticion = contexto.switchToHttp().getRequest();
    const [tipo, token] = String(peticion.headers.authorization ?? '').split(' ');
    if (tipo !== 'Bearer' || !token) throw new UnauthorizedException('Debes iniciar sesión');

    let carga: { sub: number };
    try {
      carga = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException('Sesión inválida o expirada');
    }

    // El rol se lee de la base de datos en cada petición, no del token:
    // así, si a alguien le quitan el rol de administrador, el cambio vale de inmediato.
    const usuario = this.baseDatos.bd
      .prepare('SELECT id, nombre, correo, rol FROM usuarios WHERE id = ?')
      .get(carga.sub);
    if (!usuario) throw new UnauthorizedException('La cuenta ya no existe');

    peticion.usuario = usuario;
    return true;
  }
}
