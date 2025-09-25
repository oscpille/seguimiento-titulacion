import { FastifyInstance } from 'fastify';
import { obtener_integracionCarpeta } from "../services/integracionCarpetaService";
import { requireLogin } from '../utils/auth';

export default async function expedientes(fastify: FastifyInstance) {

    fastify.get('/api/expedientes/integracion-carpeta', async (req, reply) => {
        requireLogin(req, reply);
        try {
            const { page = 1, limit = 10 } = req.query as { page?: number; limit?: number };
            const data = await obtener_integracionCarpeta(fastify, page, limit);
            return reply.send(data);
        } catch (error) {
            console.error(error);
            return reply.code(500).send('Error al obtener expedientes de Integración a Carpeta');
        }
    });
}