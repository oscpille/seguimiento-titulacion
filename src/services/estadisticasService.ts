import { FastifyInstance } from "fastify";

interface EstadisticasTitulacion {
    total: number;
    modalidad1: number;
    modalidad2: number;
    modalidad3: number;
}

export async function estadisticasTitulacion(fastify: FastifyInstance): Promise<EstadisticasTitulacion> {
    try {
        // TODO: Reemplazar esto con consultas a la BD
        // const totalResult = await fastify.pg.query("SELECT count(*) FROM expedientes WHERE ...");
        // const modalidad1Result = await fastify.pg.query("SELECT count(*) FROM expedientes WHERE modalidad = 1 AND ...");
        // etc.
        const total = 1000;
        const modalidad1 = 200;
        const modalidad2 = 350;
        const modalidad3 = 450;

        return { total, modalidad1, modalidad2, modalidad3 };
    } catch (error) {
        throw new Error("No se puedieron obtener los datos");
    }
}