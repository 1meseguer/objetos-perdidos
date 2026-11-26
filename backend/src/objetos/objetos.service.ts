import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { unlinkSync } from 'fs';
import { join } from 'path';
import { BaseDatosService } from '../base-datos/base-datos.service';
import { CATEGORIAS } from './categorias';
import { DONDE_ESTA, LUGARES } from './lugares';

export interface FiltrosObjetos {
  busqueda?: string;
  tipo?: string;
  categoria?: string;
  lugar?: string;
}

export interface UsuarioActual {
  id: number;
  nombre: string;
  rol: string;
}

// Columnas que se muestran públicamente. "contacto" NO está: solo se entrega
// por una ruta aparte que exige sesión iniciada.
const COLUMNAS_PUBLICAS = `o.id, o.tipo, o.titulo, o.descripcion, o.categoria,
  o.lugar, o.lugar_detalle AS lugarDetalle, o.fecha, o.donde_esta AS dondeEsta,
  o.url_imagen AS urlImagen, o.estado, o.creado_en AS creadoEn,
  o.usuario_id AS usuarioId, u.nombre AS publicadoPor`;

@Injectable()
export class ObjetosService {
  constructor(private baseDatos: BaseDatosService) {}

  /** Publicaciones activas, de la más nueva a la más antigua, con los filtros que lleguen. */
  obtenerTodos(filtros: FiltrosObjetos) {
    // Solo se concatenan textos fijos escritos por nosotros; lo que escribe
    // el usuario va siempre en "valores" con "?".
    const condiciones = ["o.estado = 'ACTIVO'"];
    const valores: string[] = [];

    if (filtros.tipo) {
      condiciones.push('o.tipo = ?');
      valores.push(filtros.tipo);
    }
    if (filtros.categoria) {
      condiciones.push('o.categoria = ?');
      valores.push(filtros.categoria);
    }
    if (filtros.lugar) {
      condiciones.push('o.lugar = ?');
      valores.push(filtros.lugar);
    }
    if (filtros.busqueda) {
      condiciones.push(
        '(o.titulo LIKE ? OR o.descripcion LIKE ? OR o.lugar LIKE ? OR o.lugar_detalle LIKE ?)',
      );
      const patron = `%${filtros.busqueda}%`;
      valores.push(patron, patron, patron, patron);
    }

    const sql = `SELECT ${COLUMNAS_PUBLICAS}
                 FROM objetos o JOIN usuarios u ON u.id = o.usuario_id
                 WHERE ${condiciones.join(' AND ')}
                 ORDER BY o.creado_en DESC, o.id DESC`;

    return this.baseDatos.bd.prepare(sql).all(...valores);
  }

  /** Todas las publicaciones de un usuario, también las resueltas. */
  obtenerMias(usuarioId: number) {
    return this.baseDatos.bd
      .prepare(
        `SELECT ${COLUMNAS_PUBLICAS}
         FROM objetos o JOIN usuarios u ON u.id = o.usuario_id
         WHERE o.usuario_id = ?
         ORDER BY o.creado_en DESC, o.id DESC`,
      )
      .all(usuarioId);
  }

  /** Una publicación (activa o resuelta), sin el contacto. */
  obtenerUno(id: number) {
    const objeto = this.baseDatos.bd
      .prepare(
        `SELECT ${COLUMNAS_PUBLICAS}
         FROM objetos o JOIN usuarios u ON u.id = o.usuario_id
         WHERE o.id = ?`,
      )
      .get(id);

    if (!objeto) throw new NotFoundException('Publicación no encontrada');
    return objeto;
  }

  /** El contacto de una publicación. La guardia de sesión ya se aplicó en el controlador. */
  obtenerContacto(id: number) {
    const fila = this.baseDatos.bd.prepare('SELECT contacto FROM objetos WHERE id = ?').get(id);
    if (!fila) throw new NotFoundException('Publicación no encontrada');
    return fila;
  }

  /** Valida los datos y guarda la publicación a nombre del usuario con sesión. */
  crear(usuario: UsuarioActual, datos: Record<string, string>, imagen?: Express.Multer.File) {
    const descripcion = String(datos.descripcion ?? '').trim();
    const detalleLugar = String(datos.lugarDetalle ?? '').trim();
    const errores: string[] = [];

    if (!['PERDIDO', 'ENCONTRADO'].includes(datos.tipo)) errores.push('El tipo no es válido');
    if (!datos.titulo || datos.titulo.trim().length < 3) errores.push('El título debe tener al menos 3 caracteres');
    if (datos.titulo && datos.titulo.length > 80) errores.push('El título no puede pasar de 80 caracteres');
    if (descripcion.length > 1000) errores.push('La descripción no puede pasar de 1000 caracteres');
    if (!imagen && descripcion.length < 15) {
      errores.push('Si no subes foto, la descripción debe tener al menos 15 caracteres');
    }
    if (!CATEGORIAS.includes(datos.categoria)) errores.push('La categoría no es válida');
    if (!LUGARES.includes(datos.lugar)) errores.push('El lugar no es válido');
    if (datos.lugar === 'Otro' && detalleLugar.length < 3) errores.push('Escribe cuál es el lugar');
    if (detalleLugar.length > 120) errores.push('El detalle del lugar no puede pasar de 120 caracteres');
    if (datos.tipo === 'ENCONTRADO' && !DONDE_ESTA.includes(datos.dondeEsta)) {
      errores.push('Indica dónde está el objeto ahora');
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(datos.fecha ?? '') || isNaN(Date.parse(datos.fecha))) errores.push('La fecha no es válida');
    if (!datos.contacto || datos.contacto.trim().length < 3) errores.push('Indica cómo contactarte');

    if (errores.length > 0) {
      // Si la foto ya se guardó pero los datos son inválidos, se borra para no dejar basura.
      if (imagen) this.borrarArchivo(`/uploads/${imagen.filename}`);
      throw new BadRequestException({ message: errores });
    }

    const urlImagen = imagen ? `/uploads/${imagen.filename}` : null;
    const dondeEsta = datos.tipo === 'ENCONTRADO' ? datos.dondeEsta : null;

    // Los "?" separan el SQL de los datos del usuario: así se evita la inyección SQL.
    const resultado = this.baseDatos.bd
      .prepare(
        `INSERT INTO objetos
           (tipo, titulo, descripcion, categoria, lugar, lugar_detalle, fecha,
            donde_esta, url_imagen, contacto, usuario_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        datos.tipo, datos.titulo.trim(), descripcion, datos.categoria, datos.lugar,
        detalleLugar || null, datos.fecha, dondeEsta, urlImagen, datos.contacto.trim(), usuario.id,
      );

    return { id: Number(resultado.lastInsertRowid) };
  }

  /** Marca como resuelta. Solo el dueño (o un administrador). */
  marcarResuelto(id: number, usuario: UsuarioActual) {
    const fila = this.buscarConPermiso(id, usuario);
    if (fila.estado === 'RESUELTO') throw new BadRequestException('Esta publicación ya estaba resuelta');

    this.baseDatos.bd.prepare("UPDATE objetos SET estado = 'RESUELTO' WHERE id = ?").run(id);
    return { id, estado: 'RESUELTO' };
  }

  /** Elimina la publicación y su foto. Solo el dueño (o un administrador). */
  eliminar(id: number, usuario: UsuarioActual) {
    const fila = this.buscarConPermiso(id, usuario);

    this.baseDatos.bd.prepare('DELETE FROM objetos WHERE id = ?').run(id);
    this.borrarArchivo(fila.url_imagen);
    return { eliminado: true };
  }

  // Busca la publicación y comprueba que el usuario sea el dueño o administrador.
  private buscarConPermiso(id: number, usuario: UsuarioActual) {
    const fila = this.baseDatos.bd
      .prepare('SELECT id, usuario_id, estado, url_imagen FROM objetos WHERE id = ?')
      .get(id) as { id: number; usuario_id: number; estado: string; url_imagen: string | null } | undefined;

    if (!fila) throw new NotFoundException('Publicación no encontrada');
    if (fila.usuario_id !== usuario.id && usuario.rol !== 'ADMIN') {
      throw new ForbiddenException('Esta publicación no es tuya');
    }
    return fila;
  }

  private borrarArchivo(urlImagen?: string | null) {
    if (!urlImagen) return;
    try {
      unlinkSync(join(process.cwd(), urlImagen));
    } catch {
      /* el archivo ya no existe */
    }
  }
}