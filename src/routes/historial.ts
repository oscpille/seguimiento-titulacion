import { FastifyInstance } from 'fastify';
import { obtener_observaciones } from "../services/observacionService";
import { requireLogin } from "../utils/auth";

export default async function observaciones(fastify: FastifyInstance) {

    fastify.get('/api/observaciones/:id_alumno', async (req, reply) => {
        requireLogin(req, reply);
        const { id_alumno } = req.params as { id_alumno: string };
        try {
            const observaciones = await obtener_observaciones(fastify, id_alumno);
            return reply.send(observaciones);
        } catch (error) {
            return reply.code(500).send('Error al obtener observaciones');
        }
    });

}
