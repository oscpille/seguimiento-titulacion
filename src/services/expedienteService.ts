import { FastifyInstance } from "fastify";

export async function obtener_expedientes(
  fastify: FastifyInstance,
  limit: number = 10,
  page: number = 1
): Promise<{ expedientes: any; total: any }> {
  try {
    const offset = (page - 1) * limit;
    const expedientes = await fastify.pg.query(
      `SELECT
        e.id_expediente,
        u.turno AS "turno_escolares",
        a.id_alumno AS "numero_cuenta",
        a.nombre || ' ' || a.apellido_paterno || ' ' || COALESCE(a.apellido_materno, '') AS "nombre_alumno",
        ca.nombre AS "carrera",
        m.descripcion AS "modalidad_descripcion",
        m.id_modalidad AS "opcion_titulacion_id",
        m.nombre AS "opcion_titulacion",
        ur.nombre || ' ' || COALESCE(ur.apellido_paterno, '') AS "responsable",
        COALESCE(string_agg(h.tipo_evento || ' (' || to_char(h.fecha_hora,'YYYY-MM-DD HH24:MI') || ')', ' | '), '') AS "historial",
        COALESCE(string_agg(o.detalle || ' (' || to_char(o.fecha_hora,'YYYY-MM-DD HH24:MI') || ')', ' | '), '') AS "observaciones",
        COALESCE((CURRENT_DATE - e.fecha_inicio::date),0) AS "dias_transcurridos"
      FROM expedientes e
      JOIN alumnos a      ON e.id_alumno      = a.id_alumno
      JOIN carreras ca    ON a.clave_carrera  = ca.clave_carrera
      LEFT JOIN modalidades m  ON e.id_modalidad   = m.id_modalidad
      LEFT JOIN usuarios ur ON e.id_responsable = ur.id_usuario
      LEFT JOIN citas c   ON e.id_cita        = c.id_cita
      LEFT JOIN usuarios u ON c.id_receptor   = u.id_usuario
      LEFT JOIN historial_expedientes h ON e.id_expediente = h.id_expediente
      LEFT JOIN observaciones o        ON e.id_expediente = o.id_expediente
      GROUP BY
        e.id_expediente, u.turno, a.id_alumno, ca.nombre, m.descripcion, m.id_modalidad, m.nombre, ur.nombre, ur.apellido_paterno
      ORDER BY e.fecha_inicio DESC
      LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const total = await fastify.pg.query(`SELECT COUNT(*) FROM expedientes`);

    return { expedientes: expedientes.rows, total: total.rows[0].count };
  } catch (error) {
    console.error(error);
    throw new Error("Error al obtener los expedientes");
  }
}

export async function actualizar_expediente(fastify: FastifyInstance, id_expediente: number, id_modalidad: number, responsable: string, historial: string, observaciones: string): Promise<void> {
  try {
    const userResult = await fastify.pg.query(
      `SELECT id_usuario FROM usuarios WHERE nombre || ' ' || COALESCE(apellido_paterno, '') = $1`,
      [responsable]
    );

    let id_responsable = null;
    if (userResult.rowCount > 0) {
      id_responsable = userResult.rows[0].id_usuario;
    }

    await fastify.pg.query(
      `UPDATE expedientes SET id_modalidad = $1, id_responsable = $2 WHERE id_expediente = $3`,
      [id_modalidad, id_responsable, id_expediente]
    );

    // For now, we are not updating historial and observaciones as they are aggregated fields.

  } catch (error) {
    console.error(error);
    throw new Error("Error al actualizar el expediente");
  }
}

export async function obtener_nuevas_solicitudes(
  fastify: FastifyInstance
): Promise<{ solicitudes: any; total: any }> {
  try {
    const solicitudes = await fastify.pg.query(
      `SELECT *
       FROM citas
       WHERE asistio IS TRUE
         AND documentos_recibidos IS TRUE
       ORDER BY fecha_hora`
    );

    const total = await fastify.pg.query(
      `SELECT COUNT(*) AS count
       FROM citas
       WHERE asistio IS TRUE
         AND documentos_recibidos IS TRUE`
    );

    return { solicitudes: solicitudes.rows, total: total.rows[0].count };
  } catch (error) {
    console.error(error);
    throw new Error("Error al obtener las nuevas solicitudes");
  }
}