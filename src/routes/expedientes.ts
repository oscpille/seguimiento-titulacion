import { FastifyInstance } from 'fastify';
import { obtener_expedientes, actualizar_expediente, obtener_nuevas_solicitudes } from "../services/expedienteService";
import { requireLogin } from "../utils/auth";

export default async function expedientes(fastify: FastifyInstance) {

    // GET /expedientes
    fastify.get('/api/expedientes', async (req, reply) => {
        requireLogin(req, reply);
        const { limit, page } = req.query as { limit?: number; page?: number };
        try {
            const expedientes = await obtener_expedientes(fastify, limit, page);

            return reply.send(expedientes);
        } catch (error) {

            return reply.code(500).send('Error al obtener expedientes');
        }
    });

    // PUT /expedientes/:id
    fastify.put('/api/expedientes/:id', async (req, reply) => {
        requireLogin(req, reply);
        const { id } = req.params as { id: number };
        const { id_modalidad, responsable } = req.body as { id_modalidad: number; responsable: string; };
        try {
            await actualizar_expediente(fastify, id, id_modalidad, responsable);
            return reply.send({ message: 'Expediente actualizado correctamente' });
        } catch (error) {
            console.error(error);
            return reply.code(500).send('Error al actualizar el expediente');
        }
    });

    // GET /api/expedientes/nuevas_solicitudes
    fastify.get('/api/expedientes/nuevas_solicitudes', async (req, reply) => {
        requireLogin(req, reply);
        try {
            const solicitudes = await obtener_nuevas_solicitudes(fastify);
            return reply.send(solicitudes);
        } catch (error) {
            console.error(error);
            return reply.code(500).send('Error al obtener nuevas solicitudes');
        }
    });
}