import { FastifyInstance } from 'fastify';
import { obtener_observaciones, agregar_observacion_para_alumno, marcar_observacion_atendida, obtener_todas_observaciones } from "../services/observacionService";
import { obtener_tipos_observacion } from '../services/tipoObservacionService';
import { requireLogin } from "../utils/auth";

export default async function observaciones(fastify: FastifyInstance) {

    fastify.get('/api/tipos-observacion', async (req, reply) => {
        requireLogin(req, reply);
        try {
            const tipos = await obtener_tipos_observacion(fastify);
            return reply.send(tipos);
        } catch (error) {
            return reply.code(500).send('Error al obtener los tipos de observación');
        }
    });

    fastify.post('/api/observaciones', async (req, reply) => {
        requireLogin(req, reply);
        const { id_alumno, id_tipo_observacion, detalle, id_cita } = req.body as { id_alumno: string; id_tipo_observacion: number; detalle: string; id_cita?: number };
        try {
            await agregar_observacion_para_alumno(fastify, id_alumno, id_tipo_observacion, detalle, id_cita);
            return reply.code(201).send({ message: 'Observación agregada correctamente' });
        } catch (error) {
            return reply.code(500).send('Error al agregar la observación');
        }
    });

    fastify.get('/api/observaciones/all', async (req, reply) => {
        requireLogin(req, reply);
        const { 
            page = 1, 
            limit = 10,
            cuenta,
            nombre,
            primer_apellido,
            segundo_apellido,
            carrera,
            tipo_observacion
        } = req.query as { 
            page?: number; limit?: number;
            cuenta?: string; nombre?: string;
            primer_apellido?: string; segundo_apellido?: string;
            carrera?: string; tipo_observacion?: string;
        };
        try {
            const observaciones = await obtener_todas_observaciones(fastify, page, limit, { cuenta, nombre, primer_apellido, segundo_apellido, carrera, tipo_observacion });
            return reply.send(observaciones);
        } catch (error) {
            return reply.code(500).send(`Error al obtener observaciones ${error}`);
        }
    });

    fastify.get('/api/observaciones/:id_alumno', async (req, reply) => {
        requireLogin(req, reply);
        const { id_alumno } = req.params as { id_alumno: string };
        const { page = 1, limit = 10 } = req.query as { page?: number; limit?: number };
        try {
            const observaciones = await obtener_observaciones(fastify, id_alumno, page, limit);
            return reply.send(observaciones);
        } catch (error) {
            return reply.code(500).send(`Error al obtener observaciones ${error}`);
        }
    });

    fastify.patch('/api/observaciones/:id_observacion', async (req, reply) => {
        requireLogin(req, reply);
        const { id_observacion } = req.params as { id_observacion: number };
        const { atendido } = req.body as { atendido: boolean };
        try {
            await marcar_observacion_atendida(fastify, id_observacion, atendido);
            return reply.send({ message: 'Observación actualizada correctamente.' });
        } catch (error: any) {
            return reply.code(500).send({ message: error.message || 'Error al actualizar la observación.' });
        }
    });
}
