import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AutenticacionService } from './autenticacion.service';
import { GuardiaSesion } from './guardia-sesion.guard';

@Controller('autenticacion')
export class AutenticacionController {
  constructor(private autenticacion: AutenticacionService) {}

  @Post('registro') // POST /autenticacion/registro
  registrar(@Body() datos: Record<string, string>) {
    return this.autenticacion.registrar(datos);
  }

  @Post('login') // POST /autenticacion/login
  iniciarSesion(@Body() datos: Record<string, string>) {
    return this.autenticacion.iniciarSesion(datos);
  }

  // GET /autenticacion/yo: devuelve quién es el dueño del token (sirve para validarlo)
  @UseGuards(GuardiaSesion)
  @Get('yo')
  yo(@Req() peticion: any) {
    return peticion.usuario;
  }
}
