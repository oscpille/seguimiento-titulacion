import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";


export async function obtener_historial(fastify: FastifyInstance, id_alumno?: string, page: number = 1, limit: number = 10): Promise<any> {
  try {
    let countQuery = `SELECT COUNT(*) FROM historial_expedientes he`;
    let query = `SELECT
          to_char(he.fecha_hora, 'YYYY-MM-DD HH24:MI:SS') AS "fecha_y_hora",
          a.id_alumno AS "id_del_alumno",
          CONCAT(a.nombre, ' ', a.apellido_paterno, ' ', a.apellido_materno) AS "nombre_del_alumno",
          he.comentario,
          COALESCE(CONCAT(u_accion.nombre, ' ', u_accion.apellido_paterno), 'Sistema') AS "usuario_que_realizo_la_accion",
          he.campo_status AS "estatus",
          EXISTS (
              SELECT 1
              FROM observaciones o
              JOIN tipo_observaciones tobs ON o.id_tipo_observacion = tobs.id_tipo_observacion
              WHERE o.id_expediente = e.id_expediente
              AND o.atendido = false
              AND tobs.tipo_observacion != 'Nota'
          ) AS tiene_observacion_pendiente
      FROM historial_expedientes he
      LEFT JOIN expedientes e ON he.id_expediente = e.id_expediente
      JOIN ${SCHEMAS.ACADEMICO}.alumnos a ON he.id_alumno = a.id_alumno
      LEFT JOIN usuarios u_accion ON he.id_usuario_accion = u_accion.id_usuario
    `;

    const params: any[] = [];
    let placeholderIndex = 1;

    if (id_alumno) {
      countQuery += ` JOIN ${SCHEMAS.ACADEMICO}.alumnos a ON he.id_alumno = a.id_alumno WHERE a.id_alumno = $${placeholderIndex}`
      query += ` WHERE a.id_alumno = $${placeholderIndex}`;
      params.push(id_alumno);
      placeholderIndex++;
    }

    const totalResult = await fastify.pg.query(countQuery, params);
    const total = parseInt(totalResult.rows[0].count, 10);

    query += ` ORDER BY he.fecha_hora DESC LIMIT $${placeholderIndex} OFFSET $${placeholderIndex + 1}`;
    params.push(limit, (page - 1) * limit);

    const result = await fastify.pg.query(query, params);
    return { historial: result.rows, total };

  } catch (error) {
    console.error("Error al obtener el historial:", error);
    throw new Error("Error al obtener el historial");
  }
}
