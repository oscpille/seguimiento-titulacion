import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";


export async function obtener_nuevas_solicitudes(
  fastify: FastifyInstance,
  page: number,
  limit: number
): Promise<{ solicitudes: any; total: any; modalidades: any[], responsables: any[] }> {
  try {
    const offset = (page - 1) * limit;
    // Obtener todas las modalidades y responsables para los dropdowns
    const modalidadesResult = await fastify.pg.query(`SELECT id_modalidad, nombre, tipo FROM ${SCHEMAS.TITULACION}.modalidades ORDER BY tipo, nombre`);
    const responsablesResult = await fastify.pg.query(`SELECT id_usuario, CONCAT(nombre, ' ', apellido_paterno) as nombre_completo FROM ${SCHEMAS.TITULACION}.usuarios WHERE rol IN ('oficinista', 'administrador') ORDER BY nombre_completo`);
    // Esta consulta es similar a obtener_expedientes pero filtrada para estos casos.
    const solicitudesResult = await fastify.pg.query(
      `SELECT
        e.id_expediente,
        a.id AS cuenta,
        CONCAT(a.nombre, ' ', a.primer_apellido, ' ', COALESCE(a.segundo_apellido, '')) AS nombre_completo,
        CONCAT(car.id_carrera, ' - ', car.nombre) AS carrera,
        COALESCE(m.nombre, 'No asignada') AS tipo_modalidad,
        e.id_status as estatus,
        COALESCE(m.tipo, 'Inicio de trámite') AS opcion_titulacion,
        COALESCE(CONCAT(ur.nombre, ' ', ur.apellido_paterno), 'No asignado') AS responsable,
        -- Historial concatenado
        STRING_AGG(
            CASE
                WHEN he.fecha_hora IS NOT NULL AND he.comentario IS NOT NULL THEN he.fecha_hora::text || ' - ' || he.comentario
            END, '; ' ORDER BY he.fecha_hora
        ) AS historial,
        COALESCE(EXTRACT(DAY FROM NOW() - e.fecha_inicio), 0) AS dias_transcurridos,
        a.id -- Se necesita para el botón de observaciones
    FROM ${SCHEMAS.TITULACION}.expedientes e
    JOIN ${SCHEMAS.ACADEMICO}.alumno a ON e.id_alumno = a.id
    JOIN ${SCHEMAS.ACADEMICO}.carrera car ON a.id_carrera = car.id_carrera
    LEFT JOIN ${SCHEMAS.TITULACION}.modalidades m ON e.id_modalidad = m.id_modalidad
    LEFT JOIN ${SCHEMAS.TITULACION}.usuarios ur ON e.id_responsable = ur.id_usuario
    LEFT JOIN ${SCHEMAS.TITULACION}.historial_expedientes he ON e.id_expediente = he.id_expediente
    JOIN ${SCHEMAS.TITULACION}.citas c ON e.id_cita = c.id_cita
    WHERE (c.asistencia = TRUE AND c.documentacion = TRUE)
    AND (e.id_modalidad IS NULL OR e.id_responsable IS NULL)
    GROUP BY
        e.id_expediente,
        a.id,
        a.nombre, a.primer_apellido, a.segundo_apellido,
        car.id_carrera, car.nombre, m.tipo, e.id_status,
        m.nombre, ur.nombre, ur.apellido_paterno
    ORDER BY e.fecha_inicio DESC
    LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const total = await fastify.pg.query(
      `SELECT COUNT(*) AS count
       FROM ${SCHEMAS.TITULACION}.expedientes e
       JOIN ${SCHEMAS.TITULACION}.citas c ON e.id_cita = c.id_cita
       WHERE (c.asistencia = TRUE AND c.documentacion = TRUE)
       AND (e.id_modalidad IS NULL OR e.id_responsable IS NULL)`
    );

    return { 
      solicitudes: solicitudesResult.rows, 
      total: total.rows[0].count, 
      modalidades: modalidadesResult.rows, 
      responsables: responsablesResult.rows };
  } catch (error) {
    console.error(error);
    throw new Error(`Error al obtener las nuevas solicitudes ${error}`);
  }
}
