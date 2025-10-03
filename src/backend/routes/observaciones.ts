import { FastifyInstance } from 'fastify';
import { obtener_observaciones, agregar_observacion, agregar_observacion_para_alumno } from "../services/observacionService";
import { obtener_tipos_observacion } from '../services/tipoObservacionService';
import { requireLogin } from "../utils/auth";

export default async function observaciones(fastify: FastifyInstance) {

    fastify.get('/api/observaciones/:id_alumno', async (req, reply) => {
        requireLogin(req, reply);
        const { id_alumno } = req.params as { id_alumno: string };
        try {
            const observaciones = await obtener_observaciones(fastify, id_alumno);
            return reply.send(observaciones);
        } catch (error) {
            return reply.code(500).send('Error al obtener observaciones');
        }
    });

    fastify.post('/api/observaciones', async (req, reply) => {
        requireLogin(req, reply);
        const { id_expediente, id_tipo_observacion, detalle } = req.body as { id_expediente: number, id_tipo_observacion: number, detalle: string };
        try {
            await agregar_observacion(fastify, id_expediente, id_tipo_observacion, detalle);
            return reply.send({ message: 'Observación guardada correctamente.' });
        } catch (error) {
            return reply.code(500).send({ message: (error as Error).message || 'Error al guardar la observación.' });
        }
    });

    fastify.post('/api/observaciones/alumno', async (req, reply) => {
        requireLogin(req, reply);
        const { id_alumno, id_tipo_observacion, detalle } = req.body as { id_alumno: string, id_tipo_observacion: number, detalle: string };
        try {
            await agregar_observacion_para_alumno(fastify, id_alumno, id_tipo_observacion, detalle);
            return reply.send({ message: 'Observación guardada correctamente.' });
        } catch (error) {
            return reply.code(500).send({ message: (error as Error).message || 'Error al guardar la observación.' });
        }
    });

    fastify.get('/api/tipos-observacion', async (req, reply) => {
        requireLogin(req, reply);
        try {
          const tipos = await obtener_tipos_observacion(fastify);
          reply.send(tipos);
        } catch (error) {
          reply.code(500).send({ message: 'Error al obtener los tipos de observación' });
        }
    });
}
