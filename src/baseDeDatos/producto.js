import mongoose from 'mongoose';

const esquema = new mongoose.Schema({
  _id: { type: Number },
  nombre: { type: String, required: true, trim: true, maxlength: 100, unique: true },
  imagenDatos: { type: Buffer, select: false },
  imagenTipo: { type: String },
}, { timestamps: true });

export const Producto = mongoose.model('Producto', esquema, 'productos');
