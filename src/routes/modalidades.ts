import { FastifyInstance } from 'fastify';
import { obtener_modalidades } from "../services/modalidadService";
import { requireLogin } from "../utils/auth";

export default async function modalidades(fastify: FastifyInstance) {

    fastify.get('/api/modalidades', async (req, reply) => {
        requireLogin(req, reply);
        try {
            const modalidades = await obtener_modalidades(fastify);
            return reply.send(modalidades);
        } catch (error) {
            return reply.code(500).send('Error al obtener modalidades');
        }
    });

}
