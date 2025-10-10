import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";
export async function estadisticasTitulacion(fastify: FastifyInstance): Promise<any> {
    try {
        // KPIs
        const kpisResult = await fastify.pg.query(`
            SELECT
                (SELECT COUNT(*) FROM ${SCHEMAS.TITULACION}.expedientes WHERE id_status NOT IN (11, 13)) as total_activos,
                (SELECT COUNT(*) FROM ${SCHEMAS.TITULACION}.expedientes WHERE id_status = 11) as finalizados,
                (SELECT COUNT(*) FROM ${SCHEMAS.TITULACION}.expedientes WHERE id_status = 13) as cancelados,
                (SELECT AVG(DATE_PART('day', he.fecha_hora - e.fecha_inicio)) FROM ${SCHEMAS.TITULACION}.expedientes e JOIN ${SCHEMAS.TITULACION}.historial_expedientes he ON e.id_expediente = he.id_expediente WHERE e.id_status = 11 AND he.campo_status = 'Finalizados') as tiempo_promedio
        `);
        const kpis = {
            total_activos: parseInt(kpisResult.rows[0].total_activos) || 0,
            finalizados: parseInt(kpisResult.rows[0].finalizados) || 0,
            cancelados: parseInt(kpisResult.rows[0].cancelados) || 0,
            tiempo_promedio: parseFloat(kpisResult.rows[0].tiempo_promedio).toFixed(1) || 0
        };

        // Expedientes por etapa
        const estatusResult = await fastify.pg.query(`
            SELECT s.tipo_status, COUNT(e.id_expediente) as count
            FROM ${SCHEMAS.TITULACION}.expedientes e
            JOIN ${SCHEMAS.TITULACION}.status s ON e.id_status = s.id_status
            GROUP BY s.tipo_status
        `);
        const estatusData = {
            labels: estatusResult.rows.map(r => r.tipo_status),
            counts: estatusResult.rows.map(r => parseInt(r.count))
        };

        // Modalidades populares
        const modalidadesResult = await fastify.pg.query(`
            SELECT m.nombre, COUNT(e.id_expediente) as count
            FROM ${SCHEMAS.TITULACION}.expedientes e
            JOIN ${SCHEMAS.TITULACION}.modalidades m ON e.id_modalidad = m.id_modalidad
            GROUP BY m.nombre
            ORDER BY count DESC
            LIMIT 5
        `);
        const modalidadesData = {
            labels: modalidadesResult.rows.map(r => r.nombre),
            counts: modalidadesResult.rows.map(r => parseInt(r.count))
        };

        // Expedientes atascados
        const expedientesAtascadosResult = await fastify.pg.query(`
            SELECT
                e.id_alumno as cuenta,
                CONCAT(a.nombre, ' ', a.primer_apellido) as nombre_completo,
                s.tipo_status as estatus_actual,
                DATE_PART('day', NOW() - e.fecha_inicio) as dias_en_etapa
            FROM ${SCHEMAS.TITULACION}.expedientes e
            JOIN ${SCHEMAS.ACADEMICO}.alumno a ON e.id_alumno = a.id
            JOIN ${SCHEMAS.TITULACION}.status s ON e.id_status = s.id_status
            WHERE e.id_status NOT IN (11, 13)
            ORDER BY dias_en_etapa DESC
            LIMIT 5
        `);
        const expedientes_atascados = expedientesAtascadosResult.rows;

        return {
            kpis,
            estatus_expedientes: {
                labels: estatusData.labels,
                data: estatusData.counts
            },
            modalidades_populares: {
                labels: modalidadesData.labels,
                data: modalidadesData.counts
            },
            expedientes_atascados
        };

    } catch (error) {
        console.error("Error al obtener estadisticas de titulación:", error);
        throw new Error("No se pudieron obtener los datos de estadísticas de titulación");
    }
}
