import { FastifyInstance } from 'fastify';
import { obtener_alumnos } from "../services/alumnoService";
import { requireLogin } from "../utils/auth";

export default async function alumnos(fastify: FastifyInstance) {

    // GET /alumnos
    fastify.get('/api/alumnos', async (req, reply) => {
        requireLogin(req, reply);
        const { limit, page } = req.query as { limit?: number; page?: number };
        try {
            const alumnos = await obtener_alumnos(fastify, limit, page);

            return reply.send(alumnos);
        } catch (error) {

            return reply.code(500).send('Error al obtener alumnos');
        }
    });

}
