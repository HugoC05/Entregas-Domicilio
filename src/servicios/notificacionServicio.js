import nodemailer from 'nodemailer';

const MENSAJES = {
  EN_CAMINO: (pedido, repartidor) => ({
    asunto: `Tu pedido #${pedido._id} va en camino`,
    cuerpo: `Tu pedido #${pedido._id} ya salió a reparto${repartidor ? ` con ${repartidor.nombre} (${repartidor.vehiculo})` : ''}.\nLo entregaremos en: ${pedido.direccionEntrega}.`,
  }),
  ENTREGADO: (pedido) => ({
    asunto: `Tu pedido #${pedido._id} fue entregado`,
    cuerpo: `Tu pedido #${pedido._id} (${pedido.descripcion}) fue entregado. ¡Gracias por tu compra!`,
  }),
  CANCELADO: (pedido) => ({
    asunto: `Tu pedido #${pedido._id} fue cancelado`,
    cuerpo: `Tu pedido #${pedido._id} (${pedido.descripcion}) fue cancelado.`,
  }),
};

export function configuracionCorreoDesdeEntorno() {
  const remitente = process.env.MAIL_FROM || 'Entregas a Domicilio <no-responder@entregas.com>';
  if (!process.env.SMTP_HOST) return { transporter: null, remitente };
  const puerto = Number(process.env.SMTP_PORT || 2525);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: puerto,
    secure: puerto === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 15000,
  });
  return { transporter, remitente };
}

export function crearNotificacionServicio({ transporter, remitente }) {
  const enviar = async (para, asunto, texto) => {
    if (!transporter) {
      console.log(`Correo no configurado: no se envió "${asunto}" a ${para}`);
      return false;
    }
    try {
      await transporter.sendMail({ from: remitente, to: para, subject: asunto, text: texto });
      console.log(`Correo enviado a ${para}: ${asunto}`);
      return true;
    } catch (error) {
      console.error(`No se pudo enviar el correo a ${para}:`, error.message);
      return false;
    }
  };

  return {
    pedidoCreado: (cliente, pedido) => enviar(
      cliente.correo,
      `Recibimos tu pedido #${pedido._id}`,
      `Hola ${cliente.nombre},\n\nRecibimos tu pedido #${pedido._id}: ${pedido.descripcion}.\nLo entregaremos en: ${pedido.direccionEntrega}.\n\nTe avisaremos cuando cambie de estado.`,
    ),
    estadoCambiado: async (cliente, pedido, repartidor) => {
      const armar = MENSAJES[pedido.estado];
      if (!armar) return false;
      const { asunto, cuerpo } = armar(pedido, repartidor);
      return enviar(cliente.correo, asunto, `Hola ${cliente.nombre},\n\n${cuerpo}`);
    },
  };
}
