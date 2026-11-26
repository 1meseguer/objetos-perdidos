require('dotenv/config');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

const bd = new Database(process.env.ARCHIVO_BD || 'base-datos/dev.db');
const contrasena = bcrypt.hashSync('prueba123', 10); // todas las cuentas usan esta contraseña

bd.exec('DELETE FROM reportes; DELETE FROM objetos; DELETE FROM usuarios;');

const crearUsuario = bd.prepare(
  'INSERT INTO usuarios (nombre, correo, contrasena_cifrada, rol) VALUES (?, ?, ?, ?)',
);
const ana = crearUsuario.run('Ana', 'ana@uabc.edu.mx', contrasena, 'USUARIO').lastInsertRowid;
const juan = crearUsuario.run('Juan', 'juan@uabc.edu.mx', contrasena, 'USUARIO').lastInsertRowid;
crearUsuario.run('Administrador', 'admin@uabc.edu.mx', contrasena, 'ADMIN');

const crearObjeto = bd.prepare(
  `INSERT INTO objetos
     (tipo, titulo, descripcion, categoria, lugar, lugar_detalle, fecha, donde_esta, contacto, usuario_id)
   VALUES (?, ?, ?, ?, ?, ?, date('now', ?), ?, ?, ?)`,
);
const objetos = [
  ['PERDIDO', 'Cartera negra de cuero', 'Tiene credencial de estudiante y dos tarjetas.', 'Documentos', 'Biblioteca', 'Segundo piso', '-1 day', null, 'ana@uabc.edu.mx', ana],
  ['ENCONTRADO', 'Llaves con llavero azul', 'Tres llaves y un llavero de robot.', 'Llaves', 'Cafetería', null, '-2 days', 'Lo entregué en vigilancia', 'juan@uabc.edu.mx', juan],
  ['PERDIDO', 'Audífonos inalámbricos', 'Estuche blanco, marca genérica.', 'Electrónicos', 'Laboratorios', 'Laboratorio 3', '-3 days', null, '646 555 0101', ana],
  ['ENCONTRADO', 'Sudadera gris', '', 'Ropa', 'Canchas deportivas', null, '-4 days', 'Lo tengo yo', 'juan@uabc.edu.mx', juan],
  ['PERDIDO', 'Mochila azul marino', 'Con libreta de cálculo y calculadora científica.', 'Mochilas y bolsas', 'Edificio B', 'Salón 204', '-5 days', null, '646 555 0102', ana],
  ['ENCONTRADO', 'Calculadora científica', 'Casio, con nombre escrito atrás.', 'Electrónicos', 'Otro', 'Pasillo de ingeniería', '-6 days', 'Lo dejé donde lo encontré', 'juan@uabc.edu.mx', juan],
];
const idsObjetos = objetos.map((o) => Number(crearObjeto.run(...o).lastInsertRowid));

// Dos reportes de ejemplo para que el panel de administrador tenga algo que mostrar.
const crearReporte = bd.prepare('INSERT INTO reportes (objeto_id, usuario_id, motivo) VALUES (?, ?, ?)');
crearReporte.run(idsObjetos[0], juan, 'DATOS_PERSONALES'); // la cartera de Ana
crearReporte.run(idsObjetos[3], ana, 'OTRO');              // la sudadera de Juan

console.log('Datos de prueba cargados. Contraseña de todas las cuentas: prueba123');
console.log('Cuentas: ana@uabc.edu.mx, juan@uabc.edu.mx, admin@uabc.edu.mx (administrador)');