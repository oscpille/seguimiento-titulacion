import { FastifyInstance } from "fastify";

export async function obtener_observaciones(fastify: FastifyInstance, id_alumno: string): Promise<any[]> {
  try {
    // La consulta original probablemente usaba 'he.accion' que es incorrecto.
    // Se corrige para usar 'he.comentario' que es la columna correcta para el detalle.
    const result = await fastify.pg.query(
      `SELECT 
        to_char(o.fecha_hora, 'YYYY-MM-DD') AS fecha,
        to_char(o.fecha_hora, 'HH24:MI') AS hora,
        t_obs.tipo_observacion,
        o.detalle,
        o.atendido,
        'Observaciones' AS estatus,
        u.nombre || ' ' || u.apellido_paterno AS atendido_por,
        he.comentario AS accion_historial  -- Corregido de he.accion a he.comentario
      FROM observaciones o 
      LEFT JOIN citas c ON o.id_cita = c.id_cita
      LEFT JOIN tipo_observaciones t_obs ON o.id_tipo_observacion = t_obs.id_tipo_observacion
      LEFT JOIN usuarios u ON c.id_receptor = u.id_usuario
      LEFT JOIN LATERAL (
          SELECT comentario FROM historial_expedientes
          WHERE id_expediente = o.id_expediente
          ORDER BY fecha_hora DESC
          LIMIT 1
      ) he ON true
      JOIN expedientes e ON o.id_expediente = e.id_expediente
      WHERE e.id_alumno = $1
      ORDER BY o.fecha_hora DESC;`,
      [id_alumno]
    );
    return result.rows;
  } catch (error) {
    console.error("Error al obtener observaciones:", error);
    throw error; // Re-lanzar el error para que el manejador de errores de la ruta lo capture
  }
}
