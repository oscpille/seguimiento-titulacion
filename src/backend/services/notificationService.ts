import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";

const modalidadIds: { [key: string]: number[] } = {
  '1': [1, 74, 81, 127],
  '2': [6, 7, 10, 5, 8, 279],
  '3': [9, 278, 282, 280]
};

async function getCount(fastify: FastifyInstance, whereClause: string): Promise<number> {
  const query = `SELECT COUNT(DISTINCT e.id_expediente) as count FROM ${SCHEMAS.TITULACION}.expedientes e ${whereClause}`;
  const result = await fastify.pg.query(query);
  return parseInt(result.rows[0].count, 10) || 0;
}

export async function getNotificationCounts(fastify: FastifyInstance) {
  const counts: { [key: string]: number } = {};
  try {
    // Nuevas Solicitudes - Corregido para usar las columnas correctas
    const nuevasSolicitudesResult = await fastify.pg.query(
      `SELECT COUNT(DISTINCT e.id_expediente) AS count
       FROM ${SCHEMAS.TITULACION}.expedientes e
       JOIN ${SCHEMAS.TITULACION}.citas c ON e.id_cita = c.id_cita
       WHERE (c.asistencia = TRUE AND c.documentacion = TRUE)
       AND (e.id_modalidad IS NULL OR e.id_responsable IS NULL)`
    );
    counts.nuevas_solicitudes = parseInt(nuevasSolicitudesResult.rows[0].count, 10) || 0;

    // Modalidad 1
    counts['modalidad-uno'] = await getCount(fastify, `WHERE e.id_modalidad IN (${modalidadIds['1'].join(',')}) AND ((e.id_rev_ofic = 1 AND e.id_rev_jefe = 1 AND e.id_rev_acad = 1) IS NOT TRUE)`);

    // Modalidad 2
    counts['modalidad-dos'] = await getCount(fastify, `WHERE e.id_modalidad IN (${modalidadIds['2'].join(',')}) AND ((e.id_rev_ofic = 1 AND e.id_rev_jefe = 1 AND e.id_rev_acad = 1) IS NOT TRUE)`);

    // Modalidad 3
    counts['modalidad-tres'] = await getCount(fastify, `WHERE e.id_modalidad IN (${modalidadIds['3'].join(',')}) AND ((e.id_rev_ofic = 1 AND e.id_rev_jefe = 1 AND e.id_rev_acad = 1) IS NOT TRUE)`);

    // Examen Profesional
    counts.examen_profesional = await getCount(fastify, `WHERE e.id_status = 7`);

    // Liberados (antes Integracion Carpeta)
    counts.liberados = await getCount(fastify, `JOIN ${SCHEMAS.TITULACION}.citas c ON e.id_cita = c.id_cita WHERE e.id_status = 6 AND c.asistencia = TRUE AND c.documentacion = TRUE`);

    // Impresión de Acta (usa el mismo estatus que Envío DGAE)
    counts.impresion_acta = await getCount(fastify, `WHERE e.id_status = 8`);

    // Envio DGAE
    counts.envio_dgae = await getCount(fastify, `WHERE e.id_status = 9`);

    // Finalizados y Cancelados
    counts.finalizados = await getCount(fastify, `WHERE e.id_status = 11`);
    counts.cancelados = await getCount(fastify, `WHERE e.id_status = 12`);

    const citasResult = await fastify.pg.query(
      `SELECT COUNT(*) FROM ${SCHEMAS.TITULACION}.citas WHERE asistencia = false OR documentacion = false`
    );
    counts.citas = parseInt(citasResult.rows[0].count, 10) || 0;

    return counts;
  } catch (error) {
    throw new Error(`Error al obtener los recuentos de notificaciones ${error}`);
    
  
  }


}