import { Module } from '@nestjs/common';
import { ObjetosController } from './objetos.controller';
import { ObjetosService } from './objetos.service';
import { DescripcionIaService } from './descripcion-ia.service';

@Module({
  controllers: [ObjetosController],
  providers: [ObjetosService, DescripcionIaService]
})
export class ObjetosModule {}
