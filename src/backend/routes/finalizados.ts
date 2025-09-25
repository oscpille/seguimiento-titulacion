import { FastifyInstance } from 'fastify';
import { obtener_finalizados } from "../services/finalizadosService";
import { requireLogin } from '../utils/auth';

export default async function expedientes(fastify: FastifyInstance) {

    fastify.get('/api/expedientes/finalizados', async (req, reply) => {
        requireLogin(req, reply);
        try {
            const { page = 1, limit = 10 } = req.query as { page?: number; limit?: number };
            const data = await obtener_finalizados(fastify, page, limit);
            return reply.send(data);
        } catch (error) {
            console.error(error);
            return reply.code(500).send('Error al obtener expedientes Finalizados');
        }
    });
}