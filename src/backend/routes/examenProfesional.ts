import { FastifyInstance } from 'fastify';
import { obtener_examenProfesional } from "../services/examenProfesionalService";
import { requireLogin } from '../utils/auth';

export default async function expedientes(fastify: FastifyInstance) {

    fastify.get('/api/expedientes/examen-profesional', async (req, reply) => {
        requireLogin(req, reply);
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
            const data = await obtener_examenProfesional(fastify, page, limit, { cuenta, nombre, primer_apellido, segundo_apellido, carrera });
            return reply.send(data);
        } catch (error) {
            console.error(error);
            return reply.code(500).send('Error al obtener expedientes de Examen Profesional');
        }
    });
}