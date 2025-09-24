import { FastifyInstance } from 'fastify';
import { actualizar_expediente, agregar_observacion_expediente } from "../services/expedienteService";
import { obtener_modalidadUno } from "../services/modalidadUnoService";
import { requireLogin } from '../utils/auth';

export default async function expedientes(fastify: FastifyInstance) {

    fastify.get('/api/expedientes/modalidadUno', async (req, reply) => {
        requireLogin(req, reply);
        try {
            const { page = 1, limit = 10, modalidad_tipo } = req.query as { page?: number; limit?: number, modalidad_tipo?: string };
            const modalidadUno = await obtener_modalidadUno(fastify, page, limit, modalidad_tipo);
            return reply.send(modalidadUno);
        } catch (error) {
            console.error(error);
            return reply.code(500).send('Error al obtener Modalidades Uno');
        }
    });
}