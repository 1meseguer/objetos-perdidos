import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { BaseDatosService } from '../base-datos/base-datos.service';
import { UsuarioActual } from '../objetos/objetos.service';
import { MOTIVOS } from './motivos';

@Injectable()
export class ReportesService {
  constructor(private baseDatos: BaseDatosService) {}

  /** Un usuario con sesión reporta una publicación. */
  reportar(usuario: UsuarioActual, datos: Record<string, unknown>) {
    const objetoId = Number(datos.objetoId);
    const motivo = String(datos.motivo ?? '');

    if (!Number.isInteger(objetoId)) throw new BadRequestException('La publicación no es válida');
    if (!MOTIVOS.includes(motivo)) throw new BadRequestException('El motivo no es válido');

    const objeto = this.baseDatos.bd
      .prepare('SELECT usuario_id FROM objetos WHERE id = ?')
      .get(objetoId) as { usuario_id: number } | undefined;
    if (!objeto) throw new NotFoundException('Publicación no encontrada');
    if (objeto.usuario_id === usuario.id) {
      throw new BadRequestException('No puedes reportar tu propia publicación');
    }

    const yaReportada = this.baseDatos.bd
      .prepare('SELECT id FROM reportes WHERE objeto_id = ? AND usuario_id = ?')
      .get(objetoId, usuario.id);
    if (yaReportada) throw new ConflictException('Ya reportaste esta publicación');

    this.baseDatos.bd
      .prepare('INSERT INTO reportes (objeto_id, usuario_id, motivo) VALUES (?, ?, ?)')
      .run(objetoId, usuario.id, motivo);
    return { reportado: true };
  }

  /** Todo lo que necesita el panel: las publicaciones reportadas y la lista completa. */
  obtenerPanel() {
    const bd = this.baseDatos.bd;

    // Una fila por publicación reportada; las más reportadas primero.
    const reportadas = bd
      .prepare(
        `SELECT o.id, o.tipo, o.titulo, o.estado, o.url_imagen AS urlImagen,
                u.nombre AS publicadoPor,
                COUNT(r.id) AS totalReportes, MAX(r.creado_en) AS ultimoReporte
         FROM reportes r
         JOIN objetos o  ON o.id = r.objeto_id
         JOIN usuarios u ON u.id = o.usuario_id
         GROUP BY o.id
         ORDER BY totalReportes DESC, ultimoReporte DESC`,
      )
      .all() as any[];

    // Cuántas veces se reportó cada publicación por cada motivo.
    const motivos = bd
      .prepare(
        `SELECT objeto_id AS objetoId, motivo, COUNT(*) AS cantidad
         FROM reportes GROUP BY objeto_id, motivo`,
      )
      .all() as { objetoId: number; motivo: string; cantidad: number }[];

    const reportadasConMotivos = reportadas.map((o) => ({
      ...o,
      motivos: motivos
        .filter((m) => m.objetoId === o.id)
        .map(({ motivo, cantidad }) => ({ motivo, cantidad })),
    }));

    // La lista completa incluye las resueltas, que no salen en la portada.
    const todas = bd
      .prepare(
        `SELECT o.id, o.tipo, o.titulo, o.estado, o.fecha, o.creado_en AS creadoEn,
                u.nombre AS publicadoPor
         FROM objetos o JOIN usuarios u ON u.id = o.usuario_id
         ORDER BY o.creado_en DESC, o.id DESC`,
      )
      .all();

    return { reportadas: reportadasConMotivos, todas };
  }

  /** "Descartar": el administrador revisó y la publicación está bien; se borran sus reportes. */
  descartar(objetoId: number) {
    const resultado = this.baseDatos.bd.prepare('DELETE FROM reportes WHERE objeto_id = ?').run(objetoId);
    if (resultado.changes === 0) throw new NotFoundException('Esa publicación no tiene reportes');
    return { descartados: resultado.changes };
  }
}