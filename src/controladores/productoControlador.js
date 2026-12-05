import { productoDesdeEntrada, productoSalida, idDesdeEntrada } from '../dtos/productoDto.js';
import { imagenDesdeEntrada } from '../dtos/imagenDto.js';

export function crearProductoControlador(servicio) {
  return {
    listar: async (req, res) => res.json((await servicio.listar()).map(productoSalida)),
    obtener: async (req, res) => res.json(productoSalida(await servicio.obtener(idDesdeEntrada(req.params.id)))),
    crear: async (req, res) => {
      const creado = await servicio.crear(productoDesdeEntrada(req.body));
      res.status(201).json(productoSalida(creado));
    },
    actualizar: async (req, res) => {
      const actualizado = await servicio.actualizar(idDesdeEntrada(req.params.id), productoDesdeEntrada(req.body));
      res.json(productoSalida(actualizado));
    },
    eliminar: async (req, res) => {
      await servicio.eliminar(idDesdeEntrada(req.params.id));
      res.status(204).end();
    },
    subirImagen: async (req, res) => {
      const actualizado = await servicio.guardarImagen(idDesdeEntrada(req.params.id), imagenDesdeEntrada(req.file));
      res.json(productoSalida(actualizado));
    },
    verImagen: async (req, res) => {
      const imagen = await servicio.obtenerImagen(idDesdeEntrada(req.params.id));
      res.type(imagen.tipo).send(imagen.datos);
    },
  };
}
