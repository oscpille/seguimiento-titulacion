import { FastifyInstance } from 'fastify';
import { requireLogin } from '../utils/auth';
import { obtener_liberados } from '../services/liberadosService';

export default async function liberadosRoutes(fastify: FastifyInstance) {
  fastify.get('/api/expedientes/liberados', async (req, reply) => {
    requireLogin(req, reply);

    const { page = 1, limit = 10 } = req.query as { page?: number; limit?: number };

    try {
      const data = await obtener_liberados(fastify, page, limit);
      return reply.send(data);
    } catch (error) {
      console.error('Error al obtener expedientes de Liberados:', error);
      return reply.code(500).send({ message: 'Error al obtener los expedientes de Liberados' });
    }
  });
}