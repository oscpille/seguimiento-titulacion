import { FastifyInstance } from 'fastify';
import { obtener_envioDgae } from "../services/envioDgaeService";
import { requireLogin } from '../utils/auth';

export default async function expedientes(fastify: FastifyInstance) {

    fastify.get('/api/expedientes/envio-dgae', async (req, reply) => {
        requireLogin(req, reply);
        try {
            const { page = 1, limit = 10 } = req.query as { page?: number; limit?: number };
            const data = await obtener_envioDgae(fastify, page, limit);
            return reply.send(data);
        } catch (error) {
            console.error(error);
            return reply.code(500).send(`Error al obtener expedientes de Envío a DGAE ${error}`);
        }
    });
}