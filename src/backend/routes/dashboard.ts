import { FastifyInstance } from 'fastify';
import { obtener_expedientes_atascados_paginados } from '../services/dashboardService';
import { requireLogin } from '../utils/auth';

export default async function dashboard(fastify: FastifyInstance) {

    fastify.get('/api/dashboard/expedientes-atascados', async (req, reply) => {
        requireLogin(req, reply);
        const { page = 1, limit = 10 } = req.query as { page?: number; limit?: number };
        try {
            const data = await obtener_expedientes_atascados_paginados(fastify, page, limit);
            return reply.send(data);
        } catch (error) {
            return reply.code(500).send('Error al obtener los expedientes atascados');
        }
    });
}
