import { FastifyInstance } from 'fastify';
import { getAllStatus } from '../services/statusService';
import { requireLogin } from '../utils/auth';

export default async function status(fastify: FastifyInstance) {

    fastify.get('/api/status', async (req, reply) => {
        requireLogin(req, reply);
        try {
            const status = await getAllStatus(fastify);
            return reply.send(status);
        } catch (error) {
            return reply.code(500).send('Error al obtener los status');
        }
    });
}
