import { FastifyInstance } from 'fastify';
import { getNotificationCounts } from '../services/notificationService';
import { requireLogin } from '../utils/auth';

export default async function notificationRoutes(fastify: FastifyInstance) {

    fastify.get('/api/notifications/counts', async (req, reply) => {
        requireLogin(req, reply); // Esta función puede enviar una respuesta si no hay sesión
        if (reply.sent) { // Si ya se envió una respuesta, detenemos la ejecución.
            return;
        }
        try {
            const counts = await getNotificationCounts(fastify);
            return reply.send(counts);
        } catch (error) {
            return reply.code(500).send({ message: `Error al obtener los contadores de notificaciones.${error}` });
        }
    });
}