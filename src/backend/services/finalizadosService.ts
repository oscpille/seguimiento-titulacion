import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";

export async function obtener_finalizados(
  fastify: FastifyInstance,
  page: number,
  limit: number
): Promise<{ expedientes: any; total: any; }> {
  try {
    const offset = (page - 1) * limit;
    const whereString = `WHERE e.id_status = 11`;

    const expedientesResult = await fastify.pg.query(
      `SELECT
        e.id_expediente,
        a.id AS cuenta,
        CONCAT(a.nombre, ' ', a.primer_apellido, ' ', COALESCE(a.segundo_apellido, '')) AS nombre_completo,
        CONCAT(car.id_carrera, ' - ', car.nombre) AS carrera,
        COALESCE(CONCAT(ur.nombre, ' ', ur.apellido_paterno), 'No asignado') AS usuario,
        COALESCE(m.nombre, 'No asignada') AS tipo_modalidad,
        COALESCE(m.tipo, 'Inicio de trámite') AS opcion_titulacion,
        to_char(ep.fecha_examen, 'YYYY-MM-DD') AS fecha_examen,
        a.id
    FROM ${SCHEMAS.TITULACION}.expedientes e
    JOIN ${SCHEMAS.ACADEMICO}.alumno a ON e.id_alumno = a.id
    JOIN ${SCHEMAS.ACADEMICO}.carrera car ON a.id_carrera = car.id_carrera
    LEFT JOIN ${SCHEMAS.TITULACION}.modalidades m ON e.id_modalidad = m.id_modalidad 
    LEFT JOIN ${SCHEMAS.TITULACION}.usuarios ur ON e.id_responsable = ur.id_usuario
    LEFT JOIN ${SCHEMAS.TITULACION}.examen_profesional ep ON e.id_examen = ep.id_examen
    ${whereString}
    GROUP BY 
        e.id_expediente, a.id, a.nombre, a.primer_apellido, a.segundo_apellido, 
        car.id_carrera, car.nombre, m.nombre, m.tipo, ur.nombre, ur.apellido_paterno, ep.fecha_examen
    ORDER BY e.fecha_inicio DESC, e.id_expediente
    LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const countQuery = `
      SELECT COUNT(DISTINCT e.id_expediente) as count
      FROM ${SCHEMAS.TITULACION}.expedientes e
      ${whereString}
    `;

    const total = await fastify.pg.query(countQuery);

    return { 
      expedientes: expedientesResult.rows, 
      total: total.rows[0].count
    };
  } catch (error) {
    console.error(error);
    throw new Error("Error al obtener los expedientes Finalizados");
  }
}