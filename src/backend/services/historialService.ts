import { FastifyInstance } from "fastify";

export async function obtener_historial(fastify: FastifyInstance, id_alumno?: string): Promise<any> {
  try {
    let query = `SELECT
          to_char(he.fecha_hora, 'YYYY-MM-DD HH24:MI:SS') AS fecha_movimiento,
          he.accion,
          he.campo_afectado,
          he.valor_anterior,
          he.valor_nuevo,
          he.comentario,
          a.id_alumno AS numero_cuenta,
          CONCAT(a.nombre, ' ', a.apellido_paterno, ' ', a.apellido_materno) AS nombre_alumno,
          car.nombre AS carrera,
          m.nombre AS modalidad,
          ft.proceso AS forma_titulacion,
          e.estatus AS estatus_expediente,
          CONCAT(u.nombre, ' ', u.apellido_paterno, ' ', COALESCE(u.apellido_materno,'')) AS responsable
      FROM historial_expedientes he
      JOIN expedientes e ON he.id_expediente = e.id_expediente
      JOIN alumnos a     ON e.id_alumno = a.id_alumno
      JOIN carreras car  ON a.clave_carrera = car.clave_carrera
      LEFT JOIN modalidades m ON e.id_modalidad = m.id_modalidad
      LEFT JOIN usuarios u    ON e.id_responsable = u.id_usuario
      LEFT JOIN forma_titulacion ft ON e.id_forma_titulacion = ft.id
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
