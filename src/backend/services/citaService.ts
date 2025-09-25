import { FastifyInstance } from "fastify";

export async function crear_cita(fastify: FastifyInstance, id_alumno: string, fecha_hora: string): Promise<any> {
  try {
    // 1. Crear la nueva cita
    const citaResult = await fastify.pg.query(
      `INSERT INTO citas (id_alumno, fecha_hora, asistio, documentos_recibidos) VALUES ($1, $2, false, false) RETURNING id_cita`,
      [id_alumno, fecha_hora]
    );

    // 2. Registrar el evento en el historial de expedientes
    await fastify.pg.query(
      `INSERT INTO historial_expedientes (id_alumno, accion, comentario, campo_estatus) VALUES ($1, 'Cita Agendada', 'Se ha registrado una nueva cita.', 'Cita')`,
      [id_alumno]
    );

    return citaResult.rows[0];
  } catch (error) {
    console.error("Error al crear la cita:", error);
    throw new Error("Error al crear la cita");
  }
}

export async function obtener_citas(
  fastify: FastifyInstance,
  limit: number = 10,
  page: number = 1
) {
  try {
    const offset = (page - 1) * limit;

    const query = `
  SELECT 
    c.id_cita AS "id",
    to_char(c.fecha_hora, 'YYYY-MM-DD') AS "Fecha",
    to_char(c.fecha_hora, 'HH24:MI') AS "Horario",
    a.id_alumno AS "Número de cuenta",
    a.nombre || ' ' || a.apellido_paterno || ' ' || COALESCE(a.apellido_materno, '') AS "Nombre del alumno",
    ca.nombre AS "Carrera",
    CASE 
        WHEN c.asistio = true THEN 'Sí' 
        WHEN c.asistio = false THEN 'No' 
        ELSE 'N/A' 
    END AS "¿Vino?",
    COALESCE(u.nombre || ' ' || u.apellido_paterno, 'No asignado') AS "¿Quién le atendió?",
    CASE 
        WHEN c.documentos_recibidos = true THEN 'Sí' 
        WHEN c.documentos_recibidos = false THEN 'No' 
        ELSE 'N/A' 
    END AS "¿Se recibió?",
    COALESCE(string_agg(obs.detalle, ' | '), '') AS "Observaciones"
  FROM citas c
  JOIN alumnos a ON c.id_alumno = a.id_alumno
  JOIN carreras ca ON a.clave_carrera = ca.clave_carrera
  LEFT JOIN usuarios u ON c.id_receptor = u.id_usuario
  LEFT JOIN observaciones obs ON c.id_cita = obs.id_cita
  WHERE c.asistio = false OR c.documentos_recibidos = false
  GROUP BY 
    c.id_cita, c.fecha_hora, a.id_alumno, a.nombre, a.apellido_paterno, a.apellido_materno,
    ca.nombre, c.asistio, u.nombre, u.apellido_paterno, c.documentos_recibidos
  ORDER BY c.fecha_hora ASC
  LIMIT $1 OFFSET $2
`;


    const result = await fastify.pg.query(query, [limit, offset]);
    const total = await fastify.pg.query('SELECT COUNT(*) FROM citas WHERE asistio = false OR documentos_recibidos = false');
    return {citas: result.rows, total: total.rows[0].count};
  } catch (error) {
    console.error("Error al obtener citas:", error);
    throw new Error("Error al obtener citas");
  }
}

export async function actualizar_cita(fastify: FastifyInstance, cita: {id: number, asistio: boolean, atentido_por: string, documentos_recibidos: boolean, observaciones: string}): Promise<void> {
  const {asistio, atentido_por, documentos_recibidos, observaciones, id} = cita;
  console.log("Updating cita with id:", id);
  try {
    // HACK: This is not ideal, but we need to get the user id from the name.
    // This assumes that the user name is unique.
    const userResult = await fastify.pg.query(
      `SELECT id_usuario FROM usuarios WHERE nombre || ' ' || COALESCE(apellido_paterno, '') = $1`,
      [atentido_por]
    );

    let id_receptor = null;
    if (userResult.rowCount > 0) {
      id_receptor = userResult.rows[0].id_usuario;
    }

    const result = await fastify.pg.query(
      `UPDATE citas SET asistio = $1, id_receptor = $2, documentos_recibidos = $3 WHERE id_cita = $4`,
      [asistio, id_receptor, documentos_recibidos, id]
    );

    if (result.rowCount === 0) {
      throw new Error('Cita no encontrada');
    }

    // Lógica de creación/obtención de expediente
    let id_expediente = null;
    let fueExpedienteNuevo = false;
    const citaResult = await fastify.pg.query(
      `SELECT id_alumno FROM citas WHERE id_cita = $1`,
      [id]
    );
    const id_alumno = citaResult.rows[0].id_alumno;
    
    let expedienteResult = await fastify.pg.query(
      `SELECT id_expediente FROM expedientes WHERE id_alumno = $1`,
      [id_alumno]
    );

    if (expedienteResult.rowCount > 0) {
      id_expediente = expedienteResult.rows[0].id_expediente;
    } else if (asistio && documentos_recibidos) {
      // Crear un nuevo expediente solo si no existe uno para este estudiante y se cumplen las condiciones
      const newExpedienteResult = await fastify.pg.query(
        `INSERT INTO expedientes (id_alumno, id_cita, fecha_inicio, id_modalidad) VALUES ($1, $2, NOW(), NULL) RETURNING id_expediente`,
        [id_alumno, id]
      );
      id_expediente = newExpedienteResult.rows[0].id_expediente;
      fueExpedienteNuevo = true;
    }

    // Generar y registrar el comentario detallado en el historial
    let comentarioHistorial = '';
    if (asistio && documentos_recibidos) {
      comentarioHistorial = `El alumno asistió en tiempo y forma y se recibieron documentos.`;
      if (observaciones) {
        comentarioHistorial += ` Quien atendió dejó la nota: '${observaciones}'.`;
      } else {
        comentarioHistorial += ` Quien atendió no dejó comentario alguno.`;
      }
      if (fueExpedienteNuevo) {
        comentarioHistorial += ` Nueva Solicitud creada.`;
      }
    } else if (asistio && !documentos_recibidos) {
      comentarioHistorial = `El alumno asiste pero no se reciben documentos.`;
      if (observaciones) {
        comentarioHistorial += ` Quien atendió dejó la nota: '${observaciones}'.`;
      }
      comentarioHistorial += ` Se espera una reagendación próxima.`;
    } else { // No asistió
      comentarioHistorial = `El alumno no asistió, no se recibieron documentos.`;
      if (observaciones) {
        comentarioHistorial += ` Se agregó el comentario: '${observaciones}'.`;
      }
      comentarioHistorial += ` Se espera una reagendación próxima.`;
    }

    // Si hay una observación, guardarla en la tabla de observaciones
    if (observaciones && observaciones.trim() && id_expediente) {
      await fastify.pg.query(
        `INSERT INTO observaciones (id_cita, id_expediente, fecha_hora, tipo, detalle, atendido) VALUES ($1, $2, NOW(), 'Cita', $3, false)`,
        [id, id_expediente, observaciones.trim()]
      );
    }

    await fastify.pg.query(
      `INSERT INTO historial_expedientes (id_expediente, id_alumno, accion, comentario, id_usuario_accion, campo_estatus) VALUES ($1, $2, 'Actualización de Cita', $3, $4, 'Cita')`,
      [id_expediente, id_alumno, comentarioHistorial, id_receptor]
    );

  } catch (error) {
    throw new Error('Error al actualizar la cita:'+ error);
  }
}
