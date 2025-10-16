import { FastifyInstance } from 'fastify';
import { obtener_nuevas_solicitudes } from "../services/nueva_solicitudService";
import { actualizar_expediente } from '../services/expedienteService';
import { requireLogin } from '../utils/auth';

export default async function expedientes(fastify: FastifyInstance) {

    // PUT /expedientes/:id
    fastify.put('/api/expedientes/:id', async (req, reply) => {
        const { id } = req.params as { id: string };
        const user = req.session.user;
        if (!user) {
            return reply.code(401).send({ message: 'No autorizado.' });
        }
        const { id_modalidad, responsable, id_rev_ofic, id_rev_jefe, id_rev_acad, comentario, fecha_examen, aprobacion, liberado, impresion_acta, dgae, id_tipo_observacion } = req.body as { id_modalidad: number | null; responsable: string | null; id_rev_ofic: number | null; id_rev_jefe: number | null; id_rev_acad: number | null; comentario: string | null; fecha_examen?: string; aprobacion?: boolean; liberado?: boolean; impresion_acta?: boolean; dgae?: boolean; id_tipo_observacion?: number; };
        try {
            // Llamada unificada para actualizar y registrar en el historial
            await actualizar_expediente(fastify, parseInt(id, 10), id_modalidad, responsable, id_rev_ofic, id_rev_jefe, id_rev_acad, comentario, user.id, fecha_examen, aprobacion, id_tipo_observacion, liberado, impresion_acta, dgae);
            return reply.send({ message: 'Expediente actualizado correctamente' });
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Error al actualizar el expediente';
            if (errorMessage.includes("Hay Observaciones del Tipo")) {
                console.error(`Validation error for expediente ${id}: ${errorMessage}`);
                return reply.code(409).send({ message: errorMessage }); // 409 Conflict
            }
            console.error(errorMessage);
            return reply.code(500).send({ message: errorMessage });
        }
    });

    // PUT /api/expedientes/estatus
    fastify.put('/api/expedientes/estatus', async (req, reply) => {
        const { ids, id_status } = req.body as { ids: number[]; id_status: number };

        if (!ids || ids.length === 0 || !id_status) {
            return reply.code(400).send({ message: 'Se requieren IDs de expedientes y un estatus.' });
        }

        try {
            await fastify.pg.query('UPDATE expedientes SET id_status = $1 WHERE id_expediente = ANY($2::int[])', [id_status, ids]); // id_status is now a number
            return reply.send({ message: `Estatus actualizado a "${id_status}" para ${ids.length} expedientes.` });
        } catch (error) {
            console.error('Error al actualizar estatus en lote:', error);
            return reply.code(500).send({ message: 'Error al actualizar el estatus de los expedientes.' });
        }
    });

    // GET /api/expedientes/nuevas_solicitudes
    fastify.get('/api/expedientes/nuevas_solicitudes', async (req, reply) => {
        // requireLogin(req, reply);
        try {
            const { 
                page = 1, 
                limit = 10,
                cuenta,
                nombre,
                primer_apellido,
                segundo_apellido,
                carrera
            } = req.query as { 
                page?: number; 
                limit?: number;
                cuenta?: string;
                nombre?: string;
                primer_apellido?: string;
                segundo_apellido?: string;
                carrera?: string;
            };
            const solicitudes = await obtener_nuevas_solicitudes(fastify, page, limit, { cuenta, nombre, primer_apellido, segundo_apellido, carrera });
            return reply.send(solicitudes);
        } catch (error) {
            console.error(error);
            return reply.code(500).send('Error al obtener nuevas solicitudes');
        }
    });

}