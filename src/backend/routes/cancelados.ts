import { FastifyInstance } from 'fastify';
import { obtener_cancelados } from "../services/canceladosService";
import { requireLogin } from '../utils/auth';

export default async function expedientes(fastify: FastifyInstance) {

    fastify.get('/api/expedientes/cancelados', async (req, reply) => {
        requireLogin(req, reply);
        try {
            const { page = 1, limit = 10 } = req.query as { page?: number; limit?: number };
            const data = await obtener_cancelados(fastify, page, limit);
            return reply.send(data);
        } catch (error) {
            console.error(error);
            return reply.code(500).send('Error al obtener expedientes Cancelados');
        }
    });
}