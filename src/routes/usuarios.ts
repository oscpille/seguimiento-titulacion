import { FastifyInstance } from 'fastify';
import { getUsersByRole } from '../services/userService';
import { requireLogin } from '../utils/auth';

export default async function usuarios(fastify: FastifyInstance) {

    // GET /api/usuarios/oficinistas
    fastify.get('/api/usuarios/oficinistas', async (req, reply) => {
        requireLogin(req, reply);
        try {
            const oficinistas = await getUsersByRole(fastify, 'oficinista');
            return reply.send(oficinistas);
        } catch (error) {
            console.error('Error fetching oficinistas:', error);
            return reply.code(500).send({ message: 'Error al obtener la lista de oficinistas' });
        }
    });
}