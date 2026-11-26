import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { BaseDatosService } from '../base-datos/base-datos.service';

@Injectable()
export class AutenticacionService {
  constructor(private baseDatos: BaseDatosService, private jwt: JwtService) {}

  /** Crea una cuenta nueva y la deja con la sesión iniciada. */
  async registrar(datos: Record<string, string>) {
    const nombre = String(datos.nombre ?? '').trim();
    const correo = String(datos.correo ?? '').trim().toLowerCase();
    const contrasena = String(datos.contrasena ?? '');

    const errores: string[] = [];
    if (nombre.length < 2 || nombre.length > 50) errores.push('El nombre debe tener entre 2 y 50 caracteres');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) errores.push('El correo no es válido');
    if (contrasena.length < 8) errores.push('La contraseña debe tener al menos 8 caracteres');
    if (contrasena.length > 72) errores.push('La contraseña no puede pasar de 72 caracteres');
    if (errores.length > 0) throw new BadRequestException({ message: errores });

    const existe = this.baseDatos.bd.prepare('SELECT id FROM usuarios WHERE correo = ?').get(correo);
    if (existe) throw new ConflictException('Ese correo ya está registrado');

    const contrasenaCifrada = await bcrypt.hash(contrasena, 10);
    const resultado = this.baseDatos.bd
      .prepare('INSERT INTO usuarios (nombre, correo, contrasena_cifrada) VALUES (?, ?, ?)')
      .run(nombre, correo, contrasenaCifrada);

    return this.respuestaSesion({ id: Number(resultado.lastInsertRowid), nombre, correo, rol: 'USUARIO' });
  }

  /** Comprueba correo y contraseña y devuelve un token. */
  async iniciarSesion(datos: Record<string, string>) {
    const correo = String(datos.correo ?? '').trim().toLowerCase();
    const contrasena = String(datos.contrasena ?? '');

    const usuario = this.baseDatos.bd
      .prepare('SELECT id, nombre, correo, contrasena_cifrada, rol FROM usuarios WHERE correo = ?')
      .get(correo) as
      | { id: number; nombre: string; correo: string; contrasena_cifrada: string; rol: string }
      | undefined;

    const correcto = usuario && (await bcrypt.compare(contrasena, usuario.contrasena_cifrada));
    // El mismo mensaje para "correo inexistente" y "contraseña mala": no revela qué correos existen.
    if (!correcto) throw new UnauthorizedException('Correo o contraseña incorrectos');

    return this.respuestaSesion(usuario);
  }

  // El token (JWT) es la "credencial" que el frontend enviará en cada petición protegida.
  private async respuestaSesion(usuario: { id: number; nombre: string; correo: string; rol: string }) {
    const token = await this.jwt.signAsync({ sub: usuario.id });
    return {
      token,
      usuario: { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol },
    };
  }
}
