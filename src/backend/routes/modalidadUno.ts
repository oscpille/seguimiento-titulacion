import { FastifyInstance } from 'fastify';
import { obtener_modalidadUno } from "../services/modalidadUnoService";
import { requireLogin } from '../utils/auth';

export default async function modalidadUnoRoutes(fastify: FastifyInstance) {

    fastify.get('/api/expedientes/modalidadUno', async (req, reply) => {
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
            const data = await obtener_modalidadUno(fastify, page, limit, { cuenta, nombre, primer_apellido, segundo_apellido, carrera });
            return reply.send(data);
        } catch (error) {
            console.error(error);
            return reply.code(500).send('Error al obtener expedientes de Modalidades Uno');
        }
    });
}