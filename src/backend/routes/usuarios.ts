import { FastifyInstance } from 'fastify';
import { getAllUsers, getUsersByRole } from '../services/userService';
import { requireLogin } from '../utils/auth';

export default async function usuarios(fastify: FastifyInstance) {

    fastify.get('/api/usuarios', async (req, reply) => {
        requireLogin(req, reply);
        try {
            const users = await getAllUsers(fastify);
            return reply.send(users);
        } catch (error) {
            return reply.code(500).send('Error al obtener los usuarios');
        }
    });

    fastify.get('/api/usuarios/responsables', async (req, reply) => {
        requireLogin(req, reply);
        try {
            const oficinistas = await getUsersByRole(fastify, 'oficinista');
            const administradores = await getUsersByRole(fastify, 'administrador');
            const responsables = [...oficinistas, ...administradores];
            return reply.send(responsables);
        } catch (error) {
            return reply.code(500).send('Error al obtener los responsables');
        }
    });
}