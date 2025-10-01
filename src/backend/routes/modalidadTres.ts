import { FastifyInstance } from 'fastify';
import { obtener_modalidadTres } from "../services/modalidadTresService";
import { requireLogin } from '../utils/auth';

export default async function modalidadTresRoutes(fastify: FastifyInstance) {

  // GET /api/expedientes/modalidadTres
  fastify.get('/api/expedientes/modalidadTres', async (req, reply) => {
    requireLogin(req, reply);
    try {
      const { page = 1, limit = 10 } = req.query as { page?: number; limit?: number };
      const data = await obtener_modalidadTres(fastify, page, limit);
      return reply.send(data);
    } catch (error) {
      console.error(error);
      return reply.code(500).send('Error al obtener expedientes de Modalidad Tres');
    }
  });
}