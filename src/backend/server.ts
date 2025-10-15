import Fastify from 'fastify';
import path from 'path';
import dotenv from 'dotenv';
import fastifyFormbody from '@fastify/formbody';
import viewPlugin from './plugins/view';
import dbPlugin from './plugins/db';
import homeRoutes from './routes/home';
import fastifyStatic from '@fastify/static';
import authRoutes from './routes/auth';
import sessionPlugin from './plugins/session';
import citas from './routes/citas';
import expedientes from './routes/nuevaSolicitud';
import observaciones from './routes/observaciones';
import modalidades from './routes/modalidades';
import modalidadUnoRoutes from './routes/modalidadUno';
import modalidadDosRoutes from './routes/modalidadDos';
import modalidadTresRoutes from './routes/modalidadTres';
import examenProfesionalRoutes from './routes/examenProfesional';
import liberadosRoutes from './routes/liberados';
import impresionActaRoutes from './routes/impresionActa';
import envioDgaeRoutes from './routes/envioDgae';
import finalizadosRoutes from './routes/finalizados';
import notificationRoutes from './routes/notifications';
import canceladosRoutes from './routes/cancelados';
import usuarios from './routes/usuarios';
import expedienteRoutes from './routes/expediente';
import statusRoutes from './routes/status';
import dashboardRoutes from './routes/dashboard';



// Cargar variables de entorno
dotenv.config();
const allowedIPs = process.env.ALLOWED_IPS ? process.env.ALLOWED_IPS.split(',') : [];


const app = Fastify({
    logger: {
        transport: {
            target: 'pino-pretty',
            options: {
                translateTime: 'SYS:standard',
                ignore: 'pid,hostname',
                colorize: true,
            },
        },
    },
});

app.addHook('onRequest', async (request, reply) => {
  if (allowedIPs.length === 0){
    return;
  }
  const clientIP = request.ip;
  if (!allowedIPs.includes(clientIP)) {
    reply.code(403).send({ message: 'Acceso no autorizado' });
  }
});


// Configuración de la aplicación
app.register(sessionPlugin);
app.register(fastifyFormbody);
app.register(authRoutes);
app.register(homeRoutes);
app.register(viewPlugin);
app.register(dbPlugin);
app.register(citas);
app.register(expedientes);
app.register(observaciones);
app.register(modalidades);
app.register(modalidadUnoRoutes);
app.register(modalidadDosRoutes);
app.register(modalidadTresRoutes);
app.register(examenProfesionalRoutes);
app.register(liberadosRoutes);
app.register(impresionActaRoutes);
app.register(envioDgaeRoutes);
app.register(finalizadosRoutes);
app.register(notificationRoutes);
app.register(canceladosRoutes);
app.register(usuarios);
app.register(expedienteRoutes);
app.register(statusRoutes);
app.register(dashboardRoutes);


app.register(fastifyStatic, {
  root: path.join(__dirname, '../frontend/public'),
  prefix: '/public/', // los archivos estarán accesibles desde /public/
});



// Cargar plugins, rutas, vistas, etc.
const start = async () => {
  try {
    await app.listen({ port: Number(process.env.PORT) || 3000, host: '0.0.0.0' });
    console.log(`Servidor iniciado en http://localhost:${process.env.PORT}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
