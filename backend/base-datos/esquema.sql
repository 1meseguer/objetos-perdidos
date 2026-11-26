CREATE TABLE IF NOT EXISTS usuarios (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre              TEXT NOT NULL,
  correo              TEXT NOT NULL UNIQUE,
  contrasena_cifrada  TEXT NOT NULL,
  rol                 TEXT NOT NULL DEFAULT 'USUARIO' CHECK (rol IN ('USUARIO', 'ADMIN')),
  creado_en           TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS objetos (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo           TEXT NOT NULL CHECK (tipo IN ('PERDIDO', 'ENCONTRADO')),
  titulo         TEXT NOT NULL,
  descripcion    TEXT NOT NULL DEFAULT '',
  categoria      TEXT NOT NULL,
  lugar          TEXT NOT NULL,
  lugar_detalle  TEXT,
  fecha          TEXT NOT NULL,
  donde_esta     TEXT,
  url_imagen     TEXT,
  contacto       TEXT NOT NULL,
  estado         TEXT NOT NULL DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO', 'RESUELTO')),
  creado_en      TEXT NOT NULL DEFAULT (datetime('now')),
  usuario_id     INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reportes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  objeto_id   INTEGER NOT NULL REFERENCES objetos(id) ON DELETE CASCADE,
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  motivo      TEXT NOT NULL CHECK (motivo IN ('SPAM', 'INAPROPIADO', 'DATOS_PERSONALES', 'OTRO')),
  creado_en   TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (objeto_id, usuario_id)
);
