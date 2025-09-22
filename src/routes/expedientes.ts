import { FastifyInstance } from 'fastify';
import { actualizar_expediente, obtener_nuevas_solicitudes, agregar_observacion_expediente, obtener_opciones_por_modalidad } from "../services/expedienteService";
import { requireLogin } from '../utils/auth';

export default async function expedientes(fastify: FastifyInstance) {

    // PUT /expedientes/:id
    fastify.put('/api/expedientes/:id', async (req, reply) => {
        requireLogin(req, reply);
        const { id } = req.params as { id: string };
        const { opcion_titulacion, responsable } = req.body as { opcion_titulacion: string | null; responsable: string | null; };
        try {
            await actualizar_expediente(fastify, parseInt(id, 10), opcion_titulacion, responsable);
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

    // GET /api/opciones-titulacion-por-grupo
    fastify.get('/api/opciones-titulacion-por-grupo', async (req, reply) => {
        requireLogin(req, reply);
        const { opcionesMap } = require('../services/expedienteService');
        const { grupo } = req.query as { grupo: string };
        try {
            const opciones = opcionesMap.get(grupo) || [];
            return reply.status(200).send(opciones);
        } catch (error) {
            console.error(error);
            return reply.code(500).send('Error al obtener las opciones de titulación');
        }
    });

    // POST /api/expedientes/:id/observacion
    fastify.post('/api/expedientes/:id/observacion', async (req, reply) => {
        requireLogin(req, reply);
        const { id } = req.params as { id: string };
        const { comentario } = req.body as { comentario: string };
        const user = req.session.user;

        if (!comentario || !comentario.trim()) {
            return reply.code(400).send({ message: 'El comentario no puede estar vacío.' });
        }

        if (!user) {
            return reply.code(401).send({ message: 'No autorizado. Inicie sesión para continuar.' });
        }

        try {
            const result = await agregar_observacion_expediente(fastify, parseInt(id, 10), comentario, user.id);
            if (result.rowCount > 0) {
                return reply.code(201).send({ message: 'Observación guardada correctamente.', observacion: result.rows[0] });
            } else {
                return reply.code(500).send({ message: 'Error: La observación no pudo ser guardada.' });
            }
        } catch (error) {
            console.error('Error al guardar la observación:', error);
            return reply.code(500).send({ message: 'Error interno del servidor al guardar la observación.' });
        }
    });
}