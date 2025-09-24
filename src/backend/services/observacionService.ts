import { FastifyInstance } from "fastify";

export async function obtener_observaciones(fastify: FastifyInstance, id_alumno: string): Promise<any> {
  try {
    const result = await fastify.pg.query(
      `SELECT fecha, hora, tipo, detalle, atendido FROM (
          SELECT 
            o.fecha_hora,
            to_char(o.fecha_hora, 'YYYY-MM-DD') AS fecha,
            to_char(o.fecha_hora, 'HH24:MI') AS hora,
            o.tipo,
            o.detalle,
            o.atendido
          FROM observaciones o
          LEFT JOIN citas c ON o.id_cita = c.id_cita
          LEFT JOIN expedientes e ON o.id_expediente = e.id_expediente
          WHERE c.id_alumno = $1 OR e.id_alumno = $1

          UNION ALL

          SELECT 
            he.fecha_hora,
            to_char(he.fecha_hora, 'YYYY-MM-DD') AS fecha,
            to_char(he.fecha_hora, 'HH24:MI') AS hora,
            he.accion AS tipo,
            he.comentario AS detalle,
            NULL AS atendido
          FROM historial_expedientes he
          JOIN expedientes e ON he.id_expediente = e.id_expediente
          WHERE e.id_alumno = $1 AND he.accion = 'Observación'
      ) as combined_observaciones
      ORDER BY fecha_hora DESC`,
      [id_alumno]
    );
    return result.rows;
  } catch (error) {
    console.error("Error al obtener observaciones:", error);
    throw new Error("Error al obtener observaciones");
  }
}
