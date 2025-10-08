import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";
interface EstadisticasTitulacion {
    total: number;
    [key: string]: number;
}

export async function estadisticasTitulacion(fastify: FastifyInstance): Promise<EstadisticasTitulacion> {
    try {
        const totalResult = await fastify.pg.query(`SELECT count(*) FROM ${SCHEMAS.TITULACION}.expedientes`);
        const total = parseInt(totalResult.rows[0].count);

        const modalidadesResult = await fastify.pg.query(
            `SELECT m.nombre, COUNT(e.id_expediente) as count
             FROM ${SCHEMAS.TITULACION}.expedientes e
             JOIN ${SCHEMAS.TITULACION}.modalidades m ON e.id_modalidad = m.id_modalidad
             GROUP BY m.nombre`
        );

        const estadisticas: EstadisticasTitulacion = { total };
        for (const row of modalidadesResult.rows) {
            estadisticas[row.nombre] = parseInt(row.count);
        }

        return estadisticas;
    } catch (error) {
        console.error("Error al obtener estadisticas de titulación:", error);
        throw new Error("No se pudieron obtener los datos de estadísticas de titulación");
    }
}
