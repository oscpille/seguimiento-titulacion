import { FastifyInstance } from 'fastify';
import { obtener_modalidadDos } from "../services/modalidadDosService";
import { requireLogin } from '../utils/auth';

export default async function modalidadDosRoutes(fastify: FastifyInstance) {

  // GET /api/expedientes/modalidadDos
  fastify.get('/api/expedientes/modalidadDos', async (req, reply) => {
    requireLogin(req, reply);
    try {
      const { page = 1, limit = 10 } = req.query as { page?: number; limit?: number };
      const data = await obtener_modalidadDos(fastify, page, limit);
      return reply.send(data);
    } catch (error) {
      console.error(error);
      return reply.code(500).send('Error al obtener expedientes de Modalidad Dos');
    }
  });
}