import { FastifyInstance } from 'fastify';
import { obtener_alumnos } from "../services/alumnoService";
import { requireLoginHook } from "../hooks/authHooks";

export default async function alumnos(fastify: FastifyInstance) {

    const getAlumnosSchema = {
        querystring: {
            type: 'object',
            properties: {
                limit: { type: 'integer', default: 10, minimum: 1 },
                page: { type: 'integer', default: 1, minimum: 1 }
            },
        },
        response: {
            // Aquí podrías definir el esquema de la respuesta para mayor seguridad
        }
    };

    fastify.get(
        '/api/alumnos',
        {
            schema: getAlumnosSchema,
            preHandler: [requireLoginHook] // Hook de autenticación
        },
        async (req, reply) => {
            // req.query está ahora validado y tipado correctamente
            const { limit, page } = req.query;

            try {
                // Asumiendo que `fastify.db` está disponible a través de un decorador
                const alumnos = await obtener_alumnos(fastify.db, limit, page);
                return reply.send(alumnos);
            } catch (error) {
                req.log.error(error, 'Error al obtener la lista de alumnos');
                return reply.code(500).send({ message: 'Error interno del servidor al obtener alumnos' });
            }
        }
    );
}
