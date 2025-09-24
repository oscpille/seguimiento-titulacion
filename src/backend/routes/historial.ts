import { FastifyInstance } from 'fastify';
import { obtener_historial } from "../services/historialService";
import { requireLogin } from "../utils/auth";

export default async function historial(fastify: FastifyInstance) {

    fastify.get('/api/historial', async (req, reply) => {
        requireLogin(req, reply);
        try {
            const historial = await obtener_historial(fastify);
            return reply.send(historial);
        } catch (error) {
            return reply.code(500).send('Error al obtener el historial');
        }
    });

}
