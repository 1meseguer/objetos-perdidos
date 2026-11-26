import { Module } from '@nestjs/common';
import { BaseDatosModule } from './base-datos/base-datos.module';
import { ObjetosModule } from './objetos/objetos.module';
import { AutenticacionModule } from './autenticacion/autenticacion.module';
import { ReportesModule } from './reportes/reportes.module';

@Module({
  imports: [BaseDatosModule, ObjetosModule, AutenticacionModule, ReportesModule],
})
export class AppModule {}