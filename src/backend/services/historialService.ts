import { FastifyInstance } from "fastify";

export async function obtener_historial(fastify: FastifyInstance, id_alumno?: string): Promise<any> {
  try {
    let query = `SELECT
          to_char(he.fecha_hora, 'YYYY-MM-DD HH24:MI:SS') AS "fecha_y_hora",
          a.id_alumno AS "id_del_alumno",
          CONCAT(a.nombre, ' ', a.apellido_paterno, ' ', a.apellido_materno) AS "nombre_del_alumno",
          he.comentario,
          COALESCE(CONCAT(u_accion.nombre, ' ', u_accion.apellido_paterno), 'Sistema') AS "usuario_que_realizo_la_accion",
          COALESCE(e.estatus, he.accion) AS "estatus"
      FROM historial_expedientes he
      LEFT JOIN expedientes e ON he.id_expediente = e.id_expediente
      JOIN alumnos a     ON he.id_alumno = a.id_alumno
      LEFT JOIN usuarios u_accion ON he.id_usuario_accion = u_accion.id_usuario
    `;

    const params: string[] = [];

    if (id_alumno) {
      query += ` WHERE a.id_alumno = $1`;
      params.push(id_alumno);
    }

    query += ` ORDER BY he.fecha_hora ASC;`;

    const result = await fastify.pg.query(query, params);
    return result.rows;

  } catch (error) {
    console.error("Error al obtener el historial:", error);
    throw new Error("Error al obtener el historial");
  }
}
