import { FastifyInstance } from 'fastify';
import { obtener_nuevas_solicitudes } from "../services/nueva_solicitudService";
import { actualizar_expediente, agregar_observacion_expediente } from '../services/expedienteService';
import { requireLogin } from '../utils/auth';

export default async function expedientes(fastify: FastifyInstance) {

    // PUT /expedientes/:id
    fastify.put('/api/expedientes/:id', async (req, reply) => {
        const { id } = req.params as { id: string };
        const user = req.session.user;
        if (!user) {
            return reply.code(401).send({ message: 'No autorizado.' });
        }
        const { id_modalidad, responsable, id_forma_titulacion, comentario } = req.body as { id_modalidad: number | null; responsable: string | null; id_forma_titulacion: number | null; comentario: string | null };
        try {
            await actualizar_expediente(fastify, parseInt(id, 10), id_modalidad, responsable, id_forma_titulacion, comentario, user.id);
            return reply.send({ message: 'Expediente actualizado correctamente' });
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Error al actualizar el expediente';
            console.error(errorMessage);
            return reply.code(500).send({ message: errorMessage });
        }
    });

    // PUT /api/expedientes/estatus
    fastify.put('/api/expedientes/estatus', async (req, reply) => {
        const { ids, estatus } = req.body as { ids: number[]; estatus: string };

        if (!ids || ids.length === 0 || !estatus) {
            return reply.code(400).send({ message: 'Se requieren IDs de expedientes y un estatus.' });
        }

        try {
            await fastify.pg.query('UPDATE expedientes SET estatus = $1 WHERE id_expediente = ANY($2::int[])', [estatus, ids]);
            return reply.send({ message: `Estatus actualizado a "${estatus}" para ${ids.length} expedientes.` });
        } catch (error) {
            console.error('Error al actualizar estatus en lote:', error);
            return reply.code(500).send({ message: 'Error al actualizar el estatus de los expedientes.' });
        }
    });

    // GET /api/expedientes/nuevas_solicitudes
    fastify.get('/api/expedientes/nuevas_solicitudes', async (req, reply) => {
        // requireLogin(req, reply);
        try {
            const { page = 1, limit = 10 } = req.query as { page?: number; limit?: number };
            const solicitudes = await obtener_nuevas_solicitudes(fastify, page, limit);
            return reply.send(solicitudes);
        } catch (error) {
            console.error(error);
            return reply.code(500).send('Error al obtener nuevas solicitudes');
        }
    });

    // POST /api/expedientes/:id/observacion
    fastify.post('/api/expedientes/:id/observacion', async (req, reply) => {
        // requireLogin(req, reply);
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