import { ErrorValidacion } from '../errores/errores.js';

function texto(valor, campo, max = 100) {
  if (typeof valor !== 'string' || valor.trim() === '') {
    throw new ErrorValidacion(`El campo "${campo}" es obligatorio`);
  }
  const limpio = valor.trim();
  if (limpio.length > max) throw new ErrorValidacion(`El campo "${campo}" admite máximo ${max} caracteres`);
  return limpio;
}

export function idDesdeEntrada(valor) {
  const n = Number(valor);
  if (!Number.isInteger(n) || n <= 0) throw new ErrorValidacion('"id" debe ser un número entero positivo');
  return n;
}

export function productoDesdeEntrada(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new ErrorValidacion('El cuerpo de la petición debe ser un objeto JSON');
  }
  return { nombre: texto(body.nombre, 'nombre') };
}

export const productoSalida = (p) => ({
  id: p._id,
  nombre: p.nombre,
  imagen: p.imagenTipo ? `/api/productos/${p._id}/imagen` : null,
});
