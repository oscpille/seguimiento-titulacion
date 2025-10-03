import { FastifyInstance } from 'fastify';
import { requireLogin } from '../utils/auth';
import { obtener_impresionActa } from '../services/impresionActaService';

export default async function impresionActaRoutes(fastify: FastifyInstance) {
  fastify.get('/api/expedientes/impresion-acta', async (req, reply) => {
    requireLogin(req, reply);

    const { page = 1, limit = 10 } = req.query as { page?: number; limit?: number };

    try {
      const data = await obtener_impresionActa(fastify, page, limit);
      return reply.send(data);
    } catch (error) {
      console.error('Error al obtener expedientes para Impresión de Acta:', error);
      return reply.code(500).send({ message: 'Error al obtener los expedientes para Impresión de Acta' });
    }
  });
}