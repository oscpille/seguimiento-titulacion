import { FastifyInstance } from 'fastify';
import { requireLogin, requireRole } from '../utils/auth';
import { error } from 'console';
import { title } from 'process';
import { estadisticasTitulacion } from '../services/estadisticasService';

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

    if (user.rol) return reply.view(`${user.rol}_views/nuevas_solicitudes.ejs`, { user, title: 'nuevas solicitudes' });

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
}