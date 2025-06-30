import { FastifyInstance } from 'fastify';
import { requireLogin, requireRole } from '../utils/auth';



export default async function homeRoutes(fastify: FastifyInstance) {

  fastify.get('/', async (request, reply) => {
    const user = request.session.user;
    if (user) {
      return reply.view(`${user.rol}_views/home.ejs`, { title: 'Inicio' , user});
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

    if (user.rol) return reply.view(`${user.rol}_views/citas_recibidas.ejs`, { user , title: 'citas recibidas' });

  });

  fastify.get('/nuevas_solicitudes', async (req, reply) => {
    const user = req.session.user;

    if (!user) {
      return reply.redirect('/login'); // Redirigir al login si no hay usuario en sesión
    }

    if (user.rol) return reply.view(`${user.rol}_views/nuevas_solicitudes.ejs`, { user , title: 'nuevas solicitudes' });

  });
}