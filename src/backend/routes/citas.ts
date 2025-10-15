import { FastifyInstance } from 'fastify';
import { crear_cita, obtener_citas, actualizar_cita } from "../services/citaService";
import { requireLogin } from "../utils/auth";

export default async function citas(fastify: FastifyInstance) {

    // GET /citas
    fastify.get('/api/citas', async (req, reply) => {
        requireLogin(req, reply);
        const { 
            limit = 10, 
            page = 1,
            cuenta,
            nombre,
            primer_apellido,
            segundo_apellido,
            carrera
        } = req.query as { 
            limit?: number; 
            page?: number;
            cuenta?: string;
            nombre?: string;
            primer_apellido?: string;
            segundo_apellido?: string;
            carrera?: string;
        };
        try {
            const citas = await obtener_citas(fastify, limit, page, { cuenta, nombre, primer_apellido, segundo_apellido, carrera });
            return reply.send(citas);
        } catch (error) {

            return reply.code(500).send('Error al obtener citas');
        }
    });

    fastify.put('/api/citas/:id', async (req, reply) => {
        requireLogin(req, reply);
        const { id } = req.params as { id: number };
        const { asistencia, atentido_por, documentacion, observaciones } = req.body as {
            asistencia: boolean;
            atentido_por: string;
            documentacion: boolean;
            observaciones: string;
        };
        try {
            // Pasamos el id de la URL y el cuerpo de la petición al servicio
            await actualizar_cita(fastify, {id, asistencia, atentido_por, documentacion, observaciones});
            return reply.send({ message: 'Cita actualizada correctamente' });
        } catch (error) {
            
            if (error instanceof Error) {
                console.error('Error al actualizar la cita:', error.message);
            }
            return reply.code(500).send('Error al actualizar la cita');
        }


    });

    // POST /api/citas - Crear una nueva cita
    fastify.post('/api/citas', async (request, reply) => {
        const user = request.session.user;
        if (!user) {
            return reply.code(401).send({ message: 'No autorizado' });
        }

        // Solo secretarios y administradores pueden crear citas
        if (user.rol !== 'secretaria' && user.rol !== 'admin') {
            return reply.code(403).send({ message: 'Acción no permitida para tu rol.' });
        }

        const { id_alumno, fecha_hora, id_carrera } = request.body as { id_alumno: string; fecha_hora: string; id_carrera: number; };

        if (!id_alumno || !fecha_hora || !id_carrera) {
            return reply.code(400).send({ message: 'Faltan datos requeridos: id_alumno, fecha_hora, id_carrera' });
        }

        try {
            const nuevaCita = await crear_cita(fastify, id_alumno, fecha_hora, id_carrera);
            return reply.code(201).send({ message: 'Cita creada correctamente', cita: nuevaCita });
        } catch (error) {
            fastify.log.error(error, 'Error al crear la cita');
            return reply.code(500).send({ message: 'Error interno al crear la cita.' });
        }
    });
}
