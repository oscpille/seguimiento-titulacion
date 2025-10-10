
import { FastifyInstance } from 'fastify';
import { getExpedienteByAlumnoId } from "../services/expedienteService";
import { requireLogin } from "../utils/auth";

export default async function expediente(fastify: FastifyInstance) {

    fastify.get('/api/expediente/:id', async (req, reply) => {
        requireLogin(req, reply);
        const { id } = req.params as { id: string };
        try {
            const expediente = await getExpedienteByAlumnoId(fastify, id);
            return reply.send(expediente);
        } catch (error) {
            return reply.code(500).send('Error al obtener el expediente');
        }
    });

}
