import nodemailer from 'nodemailer';

const MENSAJES = {
  EN_CAMINO: (pedido, repartidor) => ({
    asunto: `Tu pedido #${pedido._id} va en camino`,
    cuerpo: `Tu pedido con la orden #${pedido._id} ya salió a reparto${repartidor ? ` con ${repartidor.nombre} (${repartidor.vehiculo})` : ''}.\nLo entregaremos en: ${pedido.direccionEntrega}.`,
  }),
  ENTREGADO: (pedido) => ({
    asunto: `Tu pedido #${pedido._id} fue entregado`,
    cuerpo: `Tu pedido con la orden #${pedido._id} (${pedido.descripcion}) fue entregado. ¡Gracias por tu compra!`,
  }),
  CANCELADO: (pedido) => ({
    asunto: `Tu pedido #${pedido._id} fue cancelado`,
    cuerpo: `Tu pedido con la orden #${pedido._id} (${pedido.descripcion}) fue cancelado.`,
  }),
};

function separarRemitente(texto) {
  const partes = /^\s*(.*?)\s*<(.+)>\s*$/.exec(texto);
  return partes ? { name: partes[1].replace(/^"|"$/g, '') || undefined, email: partes[2] } : { email: texto.trim() };
}

function crearTransporteBrevo(llave, url) {
  return {
    sendMail: async ({ from, to, subject, text, attachments }) => {
      const respuesta = await fetch(url, {
        method: 'POST',
        headers: { 'api-key': llave, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ sender: separarRemitente(from), to: [{ email: to }], subject, textContent: text,
          ...(attachments?.length && { attachment: attachments.map((a) => ({ name: a.filename, content: a.content.toString('base64') })) }) }),
        signal: AbortSignal.timeout(15000),
      });
      if (!respuesta.ok) throw new Error(`Brevo respondió ${respuesta.status}: ${await respuesta.text()}`);
    },
  };
}

export function configuracionCorreoDesdeEntorno() {
  const remitente = process.env.MAIL_FROM || 'Entregas a Domicilio <no-responder@entregas.com>';
  if (process.env.BREVO_API_KEY) {
    return { transporter: crearTransporteBrevo(process.env.BREVO_API_KEY, process.env.BREVO_API_URL || 'https://api.brevo.com/v3/smtp/email'), remitente };
  }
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
  let generarReporte = null;

  const adjuntos = async (pedidoId) => {
    if (!generarReporte) return [];
    try {
      return [{ filename: `pedido-${pedidoId}.pdf`, content: await generarReporte(pedidoId), contentType: 'application/pdf' }];
    } catch (error) {
      console.error(`No se pudo generar el PDF del pedido ${pedidoId}:`, error.message);
      return [];
    }
  };

  const enviar = async (para, asunto, texto, pedidoId) => {
    if (!transporter) {
      console.log(`Correo no configurado: no se envió "${asunto}" a ${para}`);
      return false;
    }
    try {
      const attachments = await adjuntos(pedidoId);
      await transporter.sendMail({ from: remitente, to: para, subject: asunto, text: texto, attachments });
      console.log(`Correo enviado a ${para}: ${asunto}`);
      return true;
    } catch (error) {
      console.error(`No se pudo enviar el correo a ${para}:`, error.message);
      return false;
    }
  };

  return {
    usarReporte: (funcion) => { generarReporte = funcion; },
    pedidoCreado: (cliente, pedido) => enviar(
      cliente.correo,
      `Recibimos tu pedido #${pedido._id}`,
      `Hola ${cliente.nombre},\n\nRecibimos tu pedido con la orden#${pedido._id}: ${pedido.descripcion}.\nLo entregaremos en: ${pedido.direccionEntrega}.\n\nTe avisaremos cuando cambie de estado.`,
      pedido._id,
    ),
    estadoCambiado: async (cliente, pedido, repartidor) => {
      const armar = MENSAJES[pedido.estado];
      if (!armar) return false;
      const { asunto, cuerpo } = armar(pedido, repartidor);
      return enviar(cliente.correo, asunto, `Hola ${cliente.nombre},\n\n${cuerpo}`, pedido._id);
    },
  };
}
