import { ErrorConflicto, ErrorNoEncontrado } from '../errores/errores.js';
import { siguienteId } from '../baseDeDatos/contador.js';

export function crearProductoServicio({ Producto, Pedido }) {
  const obtener = async (id) => {
    const producto = await Producto.findById(id).lean();
    if (!producto) throw new ErrorNoEncontrado(`No existe el producto con id ${id}`);
    return producto;
  };

  const validarNombre = async (nombre, idPropio) => {
    const filtro = { nombre };
    if (idPropio) filtro._id = { $ne: idPropio };
    if (await Producto.findOne(filtro).lean()) throw new ErrorConflicto('Ya existe un producto con ese nombre');
  };

  return {
    obtener,
    listar: () => Producto.find().sort({ _id: 1 }).lean(),
    async crear(datos) {
      await validarNombre(datos.nombre);
      const producto = await Producto.create({ _id: await siguienteId('productos'), ...datos });
      return producto.toObject();
    },
    async actualizar(id, datos) {
      await obtener(id);
      await validarNombre(datos.nombre, id);
      return Producto.findByIdAndUpdate(id, datos, { returnDocument: 'after', runValidators: true }).lean();
    },
    async eliminar(id) {
      await obtener(id);
      if (await Pedido.exists({ productoId: id })) {
        throw new ErrorConflicto('No se puede eliminar: hay pedidos de este producto');
      }
      await Producto.findByIdAndDelete(id);
    },
    async guardarImagen(id, imagen) {
      await obtener(id);
      await Producto.findByIdAndUpdate(id, { imagenDatos: imagen.datos, imagenTipo: imagen.tipo });
      return obtener(id);
    },
    async obtenerImagen(id) {
      await obtener(id);
      const registro = await Producto.findById(id).select('+imagenDatos');
      if (!registro.imagenDatos) throw new ErrorNoEncontrado('El producto no tiene imagen');
      return { datos: registro.imagenDatos, tipo: registro.imagenTipo };
    },
  };
}
