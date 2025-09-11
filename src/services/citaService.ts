// src/services/citaService.ts
import { FastifyInstance } from "fastify";
import { query_citas } from "../types/type_cita";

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


    console.log("Query:", query);
    const result = await fastify.pg.query(query, [limit, offset]);
    console.log("Result:", result.rows);
    const total = await fastify.pg.query('SELECT COUNT(*) FROM citas WHERE asistio = true AND documentos_recibidos = true');
    return {citas: result.rows, total: total.rows[0].count};
  } catch (error) {
    console.error("Error al obtener citas:", error);
    throw new Error("Error al obtener citas");
  }
}

export async function actualizar_cita(fastify: FastifyInstance,cita : query_citas): Promise<void> {
  const {asistio, atentido_por, expediente_recibido, observaciones, id} = cita;
  try {
    // HACK: This is not ideal, but we need to get the user id from the name.
    // This assumes that the user name is unique.
    const userResult = await fastify.pg.query(
      `SELECT id_usuario FROM usuarios WHERE nombre || ' ' || COALESCE(apellido_paterno, '') = $1`,
      [atentido_por]
    );

    if (userResult.rowCount === 0) {
      throw new Error('Usuario no encontrado');
    }

    const id_receptor = userResult.rows[0].id_usuario;

    const result = await fastify.pg.query(
      `UPDATE citas SET asistio = $1, id_receptor = $2, documentos_recibidos = $3 WHERE id_cita = $4`,
      [asistio, id_receptor, expediente_recibido, id]
    );

    if (result.rowCount === 0) {
      throw new Error('Cita no encontrada');
    }

    if (asistio && expediente_recibido) {
      const citaResult = await fastify.pg.query(
        `SELECT id_alumno FROM citas WHERE id_cita = $1`,
        [id]
      );
      const id_alumno = citaResult.rows[0].id_alumno;

      const expedienteResult = await fastify.pg.query(
        `SELECT id_expediente FROM expedientes WHERE id_alumno = $1`,
        [id_alumno]
      );

      if (expedienteResult.rowCount === 0) {
        // Create a new expediente only if one doesn't exist for this student
        await fastify.pg.query(
          `INSERT INTO expedientes (id_alumno, id_cita, fecha_inicio, id_modalidad) VALUES ($1, $2, NOW(), 1) ON CONFLICT (id_cita) DO NOTHING`,
          [id_alumno, id]
        );
      }
    }

    if (observaciones) {
      await fastify.pg.query(
        `INSERT INTO observaciones (id_cita, fecha_hora, tipo, detalle, atendido) VALUES ($1, NOW(), $2, $3, $4)`,
        [id, 'general', observaciones, false]
      );
    }

  } catch (error) {
    throw new Error('Error al actualizar la cita:'+ error);
  }
}

export async function obtener_expedientes(
  fastify: FastifyInstance,
  limit: number = 10,
  page: number = 1
) {
  try {
    const offset = (page - 1) * limit;

    const query = `
  SELECT 
    c.id_cita AS "id_expediente",
    a.id_alumno AS "numero_cuenta",
    a.nombre || ' ' || a.apellido_paterno || ' ' || COALESCE(a.apellido_materno, '') AS "nombre_alumno",
    ca.nombre AS "carrera",
    COALESCE(u.nombre || ' ' || u.apellido_paterno, 'No asignado') AS "responsable",
    COALESCE(string_agg(obs.detalle, ' | '), '') AS "observaciones",
    '' AS "opcion_titulacion",
    '' AS "historial",
    '' AS "turno_escolares",
    0 AS "dias_transcurridos"
  FROM citas c
  JOIN alumnos a ON c.id_alumno = a.id_alumno
  JOIN carreras ca ON a.clave_carrera = ca.clave_carrera
  LEFT JOIN usuarios u ON c.id_receptor = u.id_usuario
  LEFT JOIN observaciones obs ON c.id_cita = obs.id_cita
  WHERE c.asistio = true AND c.documentos_recibidos = true
  GROUP BY 
    c.id_cita, a.id_alumno, a.nombre, a.apellido_paterno, a.apellido_materno,
    ca.nombre, u.nombre, u.apellido_paterno
  ORDER BY c.fecha_hora ASC
  LIMIT $1 OFFSET $2
`;


    console.log("Query:", query);
    const result = await fastify.pg.query(query, [limit, offset]);
    console.log("Result:", result.rows);
    const total = await fastify.pg.query('SELECT COUNT(*) FROM citas WHERE asistio = true AND documentos_recibidos = true');
    return {expedientes: result.rows, total: total.rows[0].count};
  } catch (error) {
    console.error("Error al obtener expedientes:", error);
    throw new Error("Error al obtener expedientes");
  }
}

