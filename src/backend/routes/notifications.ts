import { FastifyInstance } from 'fastify';
import { getNotificationCounts } from '../services/notificationService';
import { requireLogin } from '../utils/auth';

export default async function notificationRoutes(fastify: FastifyInstance) {

    fastify.get('/api/notifications/counts', async (req, reply) => {
        requireLogin(req, reply);
        try {
            const counts = await getNotificationCounts(fastify);
            return reply.send(counts);
        } catch (error) {
            return reply.code(500).send({ message: 'Error al obtener los contadores de notificaciones.' });
        }
    });
}