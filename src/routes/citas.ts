import { requireRole } from "../utils/auth";
import { FastifyInstance } from 'fastify';
import { obtener_citas } from "../services/citaService";
import { requireLogin } from "../utils/auth";
import { configDotenv } from "dotenv";
import { actualizar_cita } from "../services/citaService";

export default async function citas(fastify: FastifyInstance) {

    // GET /citas
    fastify.get('/api/citas', async (req, reply) => {
        requireLogin(req, reply);
        const { limit, page } = req.query as { limit?: number; page?: number };
        try {
            const citas = await obtener_citas(fastify, limit, page);

            return reply.send(citas);
        } catch (error) {

            return reply.code(500).send('Error al obtener citas');
        }
    });

    fastify.put('/api/citas/:id', async (req, reply) => {
        requireLogin(req, reply);
        const { id } = req.params as { id: number };
        const { asistio, atentido_por, expediente_recibido, observaciones } = req.body as {
            asistio: boolean;
            atentido_por: string;
            expediente_recibido: boolean;
            observaciones: string;
        };
        try {
            await actualizar_cita(fastify, {id, asistio, atentido_por, expediente_recibido, observaciones});
            return reply.send({ message: 'Cita actualizada correctamente' });
        } catch (error) {
            
            if (error instanceof Error) {
                console.error('Error al actualizar la cita:', error.message);
            }
            return reply.code(500).send('Error al actualizar la cita');
        }


    });

}