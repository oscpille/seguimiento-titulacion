import { FastifyInstance } from 'fastify';
import { obtener_alumnos, searchAlumnos } from "../services/alumnoService";
import { requireLogin } from "../utils/auth";

export default async function alumnos(fastify: FastifyInstance) {

    fastify.get('/api/alumnos/search', async (req, reply) => {
        requireLogin(req, reply);
        const { id_alumno, nombre, primer_apellido, segundo_apellido, carrera } = req.query as { id_alumno?: string, nombre?: string, primer_apellido?: string, segundo_apellido?: string, carrera?: string };
        try {
            const alumnos = await searchAlumnos(fastify, { id_alumno, nombre, primer_apellido, segundo_apellido, carrera });
            return reply.send(alumnos);
        } catch (error) {
            return reply.code(500).send('Error al buscar alumnos');
        }
    });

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
            preHandler: [requireLogin] // Hook de autenticación
        },
        async (req, reply) => {
            interface IQuery {
                limit: number;
                page: number;
            }
            const { limit, page } = req.query as IQuery;

            try {
                const alumnos = await obtener_alumnos((fastify as any).db, limit, page);
                return reply.send(alumnos);
            } catch (error) {
                req.log.error(error, 'Error al obtener la lista de alumnos');
                return reply.code(500).send({ message: 'Error interno del servidor al obtener alumnos' });
            }
        }
    );
}
