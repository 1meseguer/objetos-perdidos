import {
  BadRequestException, Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, Req,
  UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage, memoryStorage } from 'multer';
import { randomUUID } from 'crypto';
import { mkdirSync } from 'fs';
import { GuardiaSesion } from '../autenticacion/guardia-sesion.guard';
import { ObjetosService } from './objetos.service';
import { DescripcionIaService } from './descripcion-ia.service';

const EXTENSION: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

// Cómo y dónde se guardan las fotos que suben los usuarios.
const opcionesSubida = {
  storage: diskStorage({
    destination: (_req: any, _archivo: any, cb: (error: Error | null, carpeta: string) => void) => {
      mkdirSync('uploads', { recursive: true });
      cb(null, 'uploads');
    },
    filename: (_req: any, archivo: Express.Multer.File, cb: (error: Error | null, nombre: string) => void) =>
      cb(null, randomUUID() + EXTENSION[archivo.mimetype]),
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // máximo 5 MB
  fileFilter: (_req: any, archivo: Express.Multer.File, cb: (error: Error | null, aceptar: boolean) => void) =>
    cb(null, archivo.mimetype in EXTENSION),
};

// Para describir la foto solo la leemos y la reenviamos a la IA, así que va en
// memoria y no se guarda en disco. Mismos límites y tipos que al publicar.
const opcionesDescribir = {
  storage: memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: opcionesSubida.fileFilter,
};

@Controller('objetos')
export class ObjetosController {
  constructor(private readonly objetosService: ObjetosService, private readonly descripcionIa: DescripcionIaService) {}

  // GET /objetos (público)
  @Get()
  obtenerTodos(
    @Query('busqueda') busqueda?: string,
    @Query('tipo') tipo?: string,
    @Query('categoria') categoria?: string,
    @Query('lugar') lugar?: string,
  ) {
    return this.objetosService.obtenerTodos({ busqueda, tipo, categoria, lugar });
  }

  // GET /objetos/mias (solo con sesión): todas mis publicaciones, también las resueltas
  @UseGuards(GuardiaSesion)
  @Get('mias')
  obtenerMias(@Req() peticion: any) {
    return this.objetosService.obtenerMias(peticion.usuario.id);
  }

  // GET /objetos/5 (público, sin contacto)
  @Get(':id')
  obtenerUno(@Param('id', ParseIntPipe) id: number) {
    return this.objetosService.obtenerUno(id);
  }

  // GET /objetos/5/contacto (solo con sesión)
  @UseGuards(GuardiaSesion)
  @Get(':id/contacto')
  obtenerContacto(@Param('id', ParseIntPipe) id: number) {
    return this.objetosService.obtenerContacto(id);
  }

  // POST /objetos/describir-foto (solo con sesión): la IA sugiere una descripción.
  // Pide sesión porque cada llamada gasta la GPU de Colab.
  @UseGuards(GuardiaSesion)
  @Post('describir-foto')
  @UseInterceptors(FileInterceptor('imagen', opcionesDescribir))
  async describirFoto(@UploadedFile() imagen?: Express.Multer.File) {
    if (!imagen) throw new BadRequestException('Falta la imagen (jpg, png o webp, maximo 5 MB)');
    const descripcion = await this.descripcionIa.describir(imagen);
    return { descripcion };
  }

  // POST /objetos (solo con sesión): formulario con texto y foto opcional
  @UseGuards(GuardiaSesion)
  @Post()
  @UseInterceptors(FileInterceptor('imagen', opcionesSubida))
  publicar(
    @Req() peticion: any,
    @Body() datos: Record<string, string>,
    @UploadedFile() imagen?: Express.Multer.File,
  ) {
    return this.objetosService.crear(peticion.usuario, datos, imagen);
  }

  // PATCH /objetos/5/resolver (dueño o administrador)
  @UseGuards(GuardiaSesion)
  @Patch(':id/resolver')
  resolver(@Req() peticion: any, @Param('id', ParseIntPipe) id: number) {
    return this.objetosService.marcarResuelto(id, peticion.usuario);
  }

  // DELETE /objetos/5 (dueño o administrador)
  @UseGuards(GuardiaSesion)
  @Delete(':id')
  eliminar(@Req() peticion: any, @Param('id', ParseIntPipe) id: number) {
    return this.objetosService.eliminar(id, peticion.usuario);
  }
}