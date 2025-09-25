import { FastifyInstance } from 'fastify';
import { requireLogin, requireRole } from '../utils/auth';
import { error } from 'console';
import { title } from 'process';
import { estadisticasTitulacion } from '../services/estadisticasService';
import { obtener_historial } from '../services/historialService';

export default async function homeRoutes(fastify: FastifyInstance) {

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



  fastify.get('/citas_recibidas', async (req, reply) => {

    const user = req.session.user;

    if (!user) {
      return reply.redirect('/login'); // Redirigir al login si no hay usuario en sesión
    }

    if (user.rol) return reply.view(`${user.rol}_views/citas_recibidas.ejs`, { user, title: 'citas recibidas' });

  });

  fastify.get('/nuevas_solicitudes', async (req, reply) => {
    const user = req.session.user;

    if (!user) {
      return reply.redirect('/login'); // Redirigir al login si no hay usuario en sesión
    }

    if (user.rol) return reply.view(`${user.rol}_views/nuevaSolicitud.ejs`, { user, title: 'nuevas solicitudes' });

  });

  fastify.get('/modalidad-uno', async (req, reply) => {
    const user = req.session.user;

    if (!user) {
      return reply.redirect('/login'); // Redirigir al login si no hay usuario en sesión
    }
    if (user.rol) return reply.view(`admin_views/modalidadUno.ejs`, { user, title: 'Modalidad Uno' });
    
  });

  fastify.get('/examen-profesional', async (req, reply) => {
    const user = req.session.user;
    if (!user) {
      return reply.redirect('/login');
    }
    if (user.rol) return reply.view(`admin_views/examenProfesional.ejs`, { user, title: 'Examen Profesional' });
  });

  fastify.get('/integracion-carpeta', async (req, reply) => {
    const user = req.session.user;
    if (!user) {
      return reply.redirect('/login');
    }
    if (user.rol) return reply.view(`admin_views/integracionCarpeta.ejs`, { user, title: 'Integración a Carpeta' });
  });

  fastify.get('/envio-dgae', async (req, reply) => {
    const user = req.session.user;
    if (!user) {
      return reply.redirect('/login');
    }
    if (user.rol) return reply.view(`admin_views/envioDgae.ejs`, { user, title: 'Envío a DGAE' });
  });

  fastify.get('/finalizados', async (req, reply) => {
    const user = req.session.user;
    if (!user) {
      return reply.redirect('/login');
    }
    if (user.rol) return reply.view(`admin_views/finalizados.ejs`, { user, title: 'Finalizados' });
  });

  fastify.get('/cancelados', async (req, reply) => {
    const user = req.session.user;
    if (!user) {
      return reply.redirect('/login');
    }
    if (user.rol) return reply.view(`admin_views/cancelados.ejs`, { user, title: 'Cancelados' });
  });





  fastify.get('/dashboard', async (req, reply) => {
    const user = req.session.user;
    if (!user) {
      return reply.redirect('/login'); // Redirigir al login si no hay usuario en sesión
    }

    const data = await estadisticasTitulacion(fastify)
    return reply.view(`${user.rol}_views/dashboard.ejs`, { user, title: 'Dashboard', data });
  });

  fastify.get('/observaciones', async (req, reply) => {
    const user = req.session.user;

    if (!user) {
      return reply.redirect('/login'); // Redirigir al login si no hay usuario en sesión
    }

    if (user.rol) return reply.view(`${user.rol}_views/observaciones.ejs`, { user, title: 'Observaciones' });

  });

  fastify.get('/historial', async (req, reply) => {
    const user = req.session.user;

    if (!user) {
      return reply.redirect('/login'); // Redirigir al login si no hay usuario en sesión
    }

    if (user.rol) return reply.view(`${user.rol}_views/historial.ejs`, { user, title: 'Historial de Expedientes' });
  });

  // RUTA DE API PARA EL HISTORIAL
  fastify.get('/api/historial', async (req, reply) => {
    requireLogin(req, reply);
    const { id_alumno } = req.query as { id_alumno?: string };
    try {
        const historial = await obtener_historial(fastify, id_alumno);
        return reply.send(historial);
    } catch (error) {
        return reply.code(500).send('Error al obtener el historial');
    }
  });
}