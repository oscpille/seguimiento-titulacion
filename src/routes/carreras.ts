import { FastifyInstance } from 'fastify';
import { obtener_carreras } from "../services/carreraService";
import { requireLogin } from "../utils/auth";

export default async function carreras(fastify: FastifyInstance) {

    fastify.get('/api/carreras', async (req, reply) => {
        requireLogin(req, reply);
        try {
            const carreras = await obtener_carreras(fastify);
            return reply.send(carreras);
        } catch (error) {
            return reply.code(500).send('Error al obtener carreras');
        }
    });

}
