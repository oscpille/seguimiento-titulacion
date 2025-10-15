
import { FastifyInstance } from 'fastify';
import { getExpedienteById, searchExpedientes } from "../services/expedienteService";
import { requireLogin } from "../utils/auth";

export default async function expediente(fastify: FastifyInstance) {

    fastify.get('/api/expedientes/search', async (req, reply) => {
        requireLogin(req, reply);
        const { id_alumno, nombre, primer_apellido, segundo_apellido, carrera, id_status, modalidad, id_responsable, con_observaciones, con_examen, estado_general } = req.query as { id_alumno?: string, nombre?: string, primer_apellido?: string, segundo_apellido?: string, carrera?: string, id_status?: string, modalidad?: string, id_responsable?: string, con_observaciones?: string, con_examen?: string, estado_general?: string };
        try {
            const expedientes = await searchExpedientes(fastify, { id_alumno, nombre, primer_apellido, segundo_apellido, carrera, id_status, modalidad, id_responsable, con_observaciones, con_examen, estado_general });
            return reply.send(expedientes);
        } catch (error) {
            return reply.code(500).send('Error al buscar expedientes');
        }
    });

    fastify.get('/api/expediente/:id', async (req, reply) => {
        requireLogin(req, reply);
        const { id } = req.params as { id: string };
        try {
            const expediente = await getExpedienteById(fastify, parseInt(id));
            return reply.send(expediente);
        } catch (error) {
            return reply.code(500).send('Error al obtener el expediente');
        }
    });

}
