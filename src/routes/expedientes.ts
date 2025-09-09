import { FastifyInstance } from "fastify";
import { requireRole } from "../utils/auth";
import { requireLogin } from "../utils/auth";
import { obtener_expedientes } from "../services/expedienteService";
import { obtener_nuevas_solicitudes } from "../services/expedienteService";


export default async function expedientes(fastify: FastifyInstance) {


    fastify.get('/api/expedientes', async (req, reply) => {
        requireLogin(req, reply);
        const { limit } = req.query as { limit?: number };
        try {
            const expedientes = await obtener_expedientes(fastify, limit);
            reply.send(expedientes);
        } catch (error) {
            if (error instanceof Error) {
                return reply.code(500).send(`Error al obtener los expedientes:${error.message}`);
            } else {
                return reply.code(500).send('Error al obtener los expedientes');
            }
        }
    });

    // GET /expedientes
    fastify.get('/api/nuevas_solicitudes', async (req, reply) => {
        requireLogin(req, reply);
        const limit = req.query as { limit?: number };
        try {
            const nuevas_solicitudes = await obtener_nuevas_solicitudes(fastify);
            reply.send(nuevas_solicitudes);
        } catch (error) {
            if (error instanceof Error) {
                return reply.code(500).send(`Error al obtener las nuevas solicitudes:${error.message}`);
            } else {
                return reply.code(500).send('Error al obtener los expedientes');

            }
        }
    });

    // fastify.post('/api/actualizar_expediente:id', async (req, reply) => {


}