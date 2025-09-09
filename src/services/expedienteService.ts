import {FastifyInstance} from "fastify";

export async function obtener_expedientes(fastify: FastifyInstance, limit: number = 10): Promise<{ expedientes: any; total: any; }> {
  try {
    const expedientes = await fastify.pg.query(
      `SELECT 
        e.id_expediente,
        a.id_alumno AS numero_cuenta,
        a.nombre || ' ' || a.apellido_paterno || ' ' || COALESCE(a.apellido_materno, '') AS nombre_alumno,
        ca.nombre AS carrera,
        m.nombre AS opcion_titulacion,
        u.nombre || ' ' || COALESCE(u.apellido_paterno, '') AS responsable,
        (SELECT string_agg(he.nota, ' | ') FROM historial_expedientes he WHERE he.id_expediente = e.id_expediente) AS historial,
        (SELECT string_agg(o.detalle, ' | ') FROM observaciones o WHERE o.id_expediente = e.id_expediente) AS observaciones,
        EXTRACT(DAY FROM NOW() - e.fecha_inicio) AS dias_transcurridos,
        u.turno AS turno_escolares
      FROM expedientes e
      JOIN alumnos a ON e.id_alumno = a.id_alumno
      JOIN carreras ca ON a.clave_carrera = ca.clave_carrera
      LEFT JOIN modalidades m ON e.id_modalidad = m.id_modalidad
      LEFT JOIN usuarios u ON e.id_responsable = u.id_usuario
      ORDER BY e.id_expediente DESC LIMIT $1`,
      [limit]
    );
    const total = await fastify.pg.query(
      `SELECT COUNT(*) FROM expedientes`
    );
    return { expedientes: expedientes.rows, total: total.rows[0].count };
  } catch (error) {
    throw new Error('Error al obtener los expedientes');
  }
}

export async function obtener_nuevas_solicitudes(fastify: FastifyInstance): Promise<{ solicitudes: any; total: any; }> {
  try {
    const solicitudes = await fastify.pg.query(
      `select * from citas where asistio is true and documentos_recibidos is true order by fecha_hora`,
      
    );
    const total = await fastify.pg.query(
      `select * from citas where asistio is true and documentos_recibidos is true`,
    );
    return { solicitudes: solicitudes.rows, total: total.rows[0].count };
  } catch (error) {
    throw new Error('Error al obtener las nuevas solicitudes');
  }
}