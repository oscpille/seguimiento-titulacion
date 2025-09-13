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
        ur.turno AS turno_escolar,
        a.id_alumno AS cuenta,
        CONCAT(a.nombre, ' ', a.apellido_paterno, ' ', a.apellido_materno) AS nombre_completo,
        car.nombre AS carrera,
        m.tipo AS modalidad_tipo,
        m.nombre AS modalidad_nombre,
        e.estatus AS opcion_titulacion,
        CONCAT(ur.nombre, ' ', ur.apellido_paterno) AS responsable,
        STRING_AGG(
            he.fecha_hora || ' - ' || he.accion || ' - ' || COALESCE(he.campo_afectado,'') || ' ' || COALESCE(he.valor_anterior,'') || '->' || COALESCE(he.valor_nuevo,'') || ' (' || COALESCE(he.comentario,'') || ')',
            '; ' ORDER BY he.fecha_hora
        ) AS historial,
        STRING_AGG(
            o.fecha_hora || ': ' || COALESCE(o.detalle,''),
            '; ' ORDER BY o.fecha_hora
        ) AS observaciones,
        COALESCE(EXTRACT(DAY FROM NOW() - e.fecha_inicio), 0) AS dias_transcurridos
    FROM expedientes e
    JOIN alumnos a ON e.id_alumno = a.id_alumno
    JOIN carreras car ON a.clave_carrera = car.clave_carrera
    JOIN modalidades m ON e.id_modalidad = m.id_modalidad
    JOIN usuarios ur ON e.id_responsable = ur.id_usuario
    LEFT JOIN historial_expedientes he ON e.id_expediente = he.id_expediente
    LEFT JOIN observaciones o ON e.id_expediente = o.id_expediente
    GROUP BY
        e.id_expediente,
        ur.turno,
        a.id_alumno,
        a.nombre,
        a.apellido_paterno,
        a.apellido_materno,
        car.nombre,
        m.tipo,
        m.nombre,
        e.estatus,
        ur.nombre,
        ur.apellido_paterno,
        e.fecha_inicio
    ORDER BY a.id_alumno
    LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const total = await fastify.pg.query(`SELECT COUNT(*) FROM expedientes`);

    return { expedientes: expedientes.rows, total: total.rows[0].count };
  } catch (error) {
    console.error("Error al obtener los expedientes:", error);
    throw new Error("Error al obtener los expedientes");
  }
}

export async function actualizar_expediente(fastify: FastifyInstance, id_expediente: number, id_modalidad: number, responsable: string): Promise<void> {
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