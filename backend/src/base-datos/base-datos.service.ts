import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import Database from 'better-sqlite3';
import { readFileSync } from 'fs';
import { join } from 'path';

@Injectable()
export class BaseDatosService implements OnModuleInit, OnModuleDestroy {
  bd!: Database.Database;

  onModuleInit() {
    this.bd = new Database(process.env.ARCHIVO_BD || 'base-datos/dev.db');

    this.bd.pragma('foreign_keys = ON'); // obliga a respetar las relaciones entre tablas

    // Ejecuta esquema.sql para crear la tabla si todavía no existe
    const esquema = readFileSync(join(process.cwd(), 'base-datos', 'esquema.sql'), 'utf8');
    this.bd.exec(esquema);
  }

  onModuleDestroy() {
    this.bd.close();
  }
}