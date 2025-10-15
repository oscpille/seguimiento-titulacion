import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { requireLogin } from '../utils/auth';
import { User } from '../types/user';
import { title } from 'process';
import { obtener_datos_dashboard } from '../services/dashboardService';
import { obtener_historial } from '../services/historialService';
import { reagendar_examen } from '../services/examenProfesionalService';
import { buscar_alumnos } from '../services/alumnoService';
import { actualizar_expediente, agregar_observacion_expediente_con_usuario } from '../services/expedienteService';
import { getAllCarreras, searchCarreras } from '../services/carreraService';

export default async function homeRoutes(fastify: FastifyInstance) {

  // Hook para verificar la sesión en las rutas de las vistas
  const requireLoginView = (req: FastifyRequest, reply: FastifyReply, done: (err?: Error) => void) => {
    if (!req.session.user) {
      return reply.redirect('/login');
    }
    done();
  };

  // Manejadores de errores
  fastify.setNotFoundHandler((request, reply) => {
    const title = 'Página no encontrada';
    const message = 'Lo sentimos, la página que buscas no existe.';
    reply.status(404).view('error/404.ejs', { "title": title, "message": message });
  });

  fastify.setErrorHandler((error, request, reply) => {
    console.error('Error:', error);
    const title = 'Error del servidor';
    const message = 'Ha ocurrido un error en el servidor. Por favor, inténtalo de nuevo más tarde.';
    reply.status(500).view('error/500.ejs', { "title": title, "message": message, "error": error });
  });

  fastify.get('/', async (request, reply) => {
    const user = request.session.user;
    if (user) {
      return reply.view(`${user.rol}_views/home.ejs`, { title: 'Inicio', user });
    }
    else {
      return reply.redirect('/login');
    }
  });

  // Rutas de vistas protegidas por el hook de login
  fastify.register(async (instance) => {
    instance.addHook('preHandler', requireLoginView);

    instance.get('/citas_recibidas', async (req, reply) => {
      const user = req.session.user!;
      return reply.view(`${user.rol}_views/citas_recibidas.ejs`, { user, title: 'citas recibidas' });
    });

    instance.get('/nuevas_solicitudes', async (req, reply) => {
      const user = req.session.user!;
      return reply.view(`${user.rol}_views/nuevaSolicitud.ejs`, { user, title: 'nuevas solicitudes' });
    });

    instance.get('/modalidad-uno', async (req, reply) => {
      return reply.view(`admin_views/modalidadUno.ejs`, { user: req.session.user, title: 'Modalidad Uno' });
    });

    instance.get('/modalidad-dos', async (req, reply) => {
      return reply.view(`admin_views/modalidadDos.ejs`, { user: req.session.user, title: 'Modalidad Dos' });
    });

    instance.get('/modalidad-tres', async (req, reply) => {
      return reply.view(`admin_views/modalidadTres.ejs`, { user: req.session.user, title: 'Modalidad Tres' });
    });

    instance.get('/examen-profesional', async (req, reply) => {
      return reply.view(`admin_views/examenProfesional.ejs`, { user: req.session.user, title: 'Examen Profesional' });
    });

    instance.get('/liberados', async (req, reply) => {
      return reply.view(`admin_views/liberados.ejs`, { user: req.session.user, title: 'Liberados' });
    });

    instance.get('/impresion-acta', async (req, reply) => {
      return reply.view(`admin_views/impresionActa.ejs`, { user: req.session.user, title: 'Impresión de Acta' });
    });

    instance.get('/envio-dgae', async (req, reply) => {
      return reply.view(`admin_views/envioDgae.ejs`, { user: req.session.user, title: 'Envío a DGAE' });
    });

    instance.get('/finalizados', async (req, reply) => {
      return reply.view(`admin_views/finalizados.ejs`, { user: req.session.user, title: 'Finalizados' });
    });

    instance.get('/cancelados', async (req, reply) => {
      return reply.view(`admin_views/cancelados.ejs`, { user: req.session.user, title: 'Cancelados' });
    });

    instance.get('/dashboard', async (req, reply) => {
      const dashboardData = await obtener_datos_dashboard(fastify);
      return reply.view(`${req.session.user!.rol}_views/dashboard.ejs`, { user: req.session.user, title: 'Dashboard', data: dashboardData, currentPage: 'dashboard' });
    });

    instance.get('/observaciones', async (req, reply) => {
      return reply.view(`${req.session.user!.rol}_views/observaciones.ejs`, { user: req.session.user, title: 'Observaciones' });
    });

    instance.get('/historial', async (req, reply) => {
      return reply.view(`${req.session.user!.rol}_views/historial.ejs`, { user: req.session.user, title: 'Historial de Expedientes' });
    });
  });

  // RUTA DE API PARA EL HISTORIAL
  fastify.get('/api/historial', async (req, reply) => {
    requireLogin(req, reply);
    const { id_alumno, page, limit } = req.query as { id_alumno?: string, page?: number, limit?: number };
    try {
        const historial = await obtener_historial(fastify, id_alumno, page, limit);
        return reply.send(historial);
    } catch (error) {
        return reply.code(500).send(`Error al obtener el historial ${error}`);
    }
  });

  // RUTA DE API PARA OBTENER CARRERAS
  fastify.get('/api/carreras', async (req, reply) => {
    requireLogin(req, reply);
    try {
      const carreras = await getAllCarreras(fastify);
      return reply.send(carreras);
    } catch (error) {
      return reply.code(500).send({ message: `Error al obtener las carreras: ${(error as Error).message}` });
    }
  });

  fastify.get('/api/carreras/search', async (req, reply) => {
    requireLogin(req, reply);
    const { term } = req.query as { term?: string };
    try {
      const carreras = await searchCarreras(fastify, term || '');
      return reply.send(carreras);
    } catch (error) {
      return reply.code(500).send({ message: `Error al buscar carreras: ${(error as Error).message}` });
    }
  });

  // RUTA DE API PARA BÚSQUEDA DE ALUMNOS
  fastify.get('/api/alumnos/search', async (req, reply) => {
    requireLogin(req, reply);
    try {
      const searchResults = await buscar_alumnos(fastify, req.query as { [key: string]: string });
      return reply.send(searchResults);
    } catch (error) {
      return reply.code(500).send({ message: `Error al buscar alumnos: ${(error as Error).message}` });
    }
  });

  // RUTA DE API PARA REAGENDAR EXAMEN PROFESIONAL
  fastify.post('/api/expedientes/reagendar-examen', async (req, reply) => {
    if (!req.session.user) {
      return reply.code(401).send({ message: 'No autorizado' });
    }
    const { id_expediente, id_alumno, fecha_examen } = req.body as { id_expediente: number, id_alumno: string, fecha_examen?: string };
    const id_usuario = req.session.user.id; // Corregido para usar la propiedad correcta del objeto de sesión
    try {
        await reagendar_examen(fastify, id_expediente, id_alumno, id_usuario, fecha_examen);
        return reply.send({ message: 'Examen reagendado correctamente.' });
    } catch (error) {
        return reply.code(500).send({ message: (error as Error).message || 'Error al reagendar el examen.' });
    }
  });
}