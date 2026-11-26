import { Injectable, BadGatewayException } from '@nestjs/common';

// El prompt va en español para que el modelo responda en español sin traductor.
const INSTRUCCION =
  'Describe en español este objeto: que es, color, material, marca y señas particulares. ' +
  'Maximo dos oraciones. No describas el fondo. ' +
  'No transcribas numeros, credenciales ni nombres.';

@Injectable()
export class DescripcionIaService {
  async describir(archivo: { mimetype: string; buffer: Buffer }): Promise<string> {
    const url = process.env.URL_IA;
    if (!url) throw new BadGatewayException('La IA no esta configurada');

    const imagen = `data:${archivo.mimetype};base64,${archivo.buffer.toString('base64')}`;

    try {
      const respuesta = await fetch(`${url}/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-token': process.env.TOKEN_IA ?? '',
        },
        body: JSON.stringify({ image: imagen, prompt: INSTRUCCION }),
        // Sin limite de tiempo, la persona se quedaria esperando si Colab se apaga.
        signal: AbortSignal.timeout(60000),
      });
      const datos = await respuesta.json();
      if (!respuesta.ok || !datos.text) {
        // El detalle tecnico va al log del backend, no se le muestra al usuario.
        console.error('Error de Colab:', datos.error ?? respuesta.status);
        throw new Error('fallo');
      }
      return String(datos.text).trim();
    } catch {
      throw new BadGatewayException('No se pudo generar la descripcion');
    }
  }
}