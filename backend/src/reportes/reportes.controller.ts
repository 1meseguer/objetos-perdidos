import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Req, UseGuards } from '@nestjs/common';
import { GuardiaSesion } from '../autenticacion/guardia-sesion.guard';
import { GuardiaAdmin } from '../autenticacion/guardia-admin.guard';
import { ReportesService } from './reportes.service';

@Controller('reportes')
export class ReportesController {
  constructor(private readonly reportesService: ReportesService) {}

  // POST /reportes (con sesión): { objetoId, motivo }
  @UseGuards(GuardiaSesion)
  @Post()
  reportar(@Req() peticion: any, @Body() datos: Record<string, unknown>) {
    return this.reportesService.reportar(peticion.usuario, datos);
  }

  // GET /reportes (solo administrador): reportadas + lista completa
  // El orden de las guardias importa: primero la sesión, luego el rol.
  @UseGuards(GuardiaSesion, GuardiaAdmin)
  @Get()
  obtenerPanel() {
    return this.reportesService.obtenerPanel();
  }

  // DELETE /reportes/5 (solo administrador): descarta los reportes de la publicación 5
  @UseGuards(GuardiaSesion, GuardiaAdmin)
  @Delete(':objetoId')
  descartar(@Param('objetoId', ParseIntPipe) objetoId: number) {
    return this.reportesService.descartar(objetoId);
  }
}