import { FastifyInstance } from "fastify";
import { agregar_observacion_expediente_con_usuario } from "./expedienteService";
import { SCHEMAS } from "../config/config";
export async function obtener_examenProfesional(
  fastify: FastifyInstance,
  page: number,
  limit: number
): Promise<{ expedientes: any; total: any; modalidades: any[], responsables: any[], revisiones: any[] }> {
  try {
    const offset = (page - 1) * limit;

    // Mostrar expedientes que tienen el estatus de 'Examen Profesional' (ID 7)
    const whereString = `WHERE e.id_status = 7`;

    const modalidadesResult = await fastify.pg.query(`SELECT id_modalidad, nombre, tipo FROM ${SCHEMAS.TITULACION}.modalidades ORDER BY tipo, nombre`);
    const responsablesResult = await fastify.pg.query(`SELECT id_usuario, CONCAT(nombre, ' ', apellido_paterno) as nombre_completo FROM ${SCHEMAS.TITULACION}.usuarios WHERE rol IN ('oficinista', 'administrador') ORDER BY nombre_completo`);
    const revisionesResult = await fastify.pg.query(`SELECT id_revision, rev_estatus FROM ${SCHEMAS.TITULACION}.revision ORDER BY id_revision`);
    
    const expedientesResult = await fastify.pg.query(
      `SELECT
        e.id_expediente,
        a.id AS cuenta,
        CONCAT(a.nombre, ' ', a.primer_apellido, ' ', COALESCE(a.segundo_apellido, '')) AS nombre_completo,
        CONCAT(car.id, ' - ', car.nombre) AS carrera,
        COALESCE(m.nombre, 'No asignada') AS tipo_modalidad,
        COALESCE(m.tipo, 'Inicio de trámite') AS opcion_titulacion,
        e.id_rev_ofic,
        e.id_rev_jefe,
        e.id_rev_acad,
        ep.fecha_examen,
        ep.aprobacion,
        COALESCE(CONCAT(ur.nombre, ' ', ur.apellido_paterno), 'No asignado') AS responsable,
        STRING_AGG(
         CASE
             WHEN he.fecha_hora IS NOT NULL AND he.comentario IS NOT NULL THEN
                 he.fecha_hora::text || ' - ' || he.comentario
         END,
         '; ' ORDER BY he.fecha_hora) AS historial,
        COALESCE(EXTRACT(DAY FROM NOW() - e.fecha_inicio), 0) AS dias_transcurridos,
        a.id
    FROM ${SCHEMAS.TITULACION}.expedientes e 
    JOIN ${SCHEMAS.ACADEMICO}.alumno a ON e.id_alumno = a.id
    JOIN ${SCHEMAS.ACADEMICO}.carrera car ON a.id_carrera = car.id
    LEFT JOIN ${SCHEMAS.TITULACION}.modalidades m ON e.id_modalidad = m.id_modalidad
    LEFT JOIN ${SCHEMAS.TITULACION}.usuarios ur ON e.id_responsable = ur.id_usuario
    LEFT JOIN ${SCHEMAS.TITULACION}.revision r_ofic ON e.id_rev_ofic = r_ofic.id_revision
    LEFT JOIN ${SCHEMAS.TITULACION}.revision r_jefe ON e.id_rev_jefe = r_jefe.id_revision
    LEFT JOIN ${SCHEMAS.TITULACION}.revision r_acad ON e.id_rev_acad = r_acad.id_revision
    LEFT JOIN ${SCHEMAS.TITULACION}.examen_profesional ep ON e.id_examen = ep.id_examen
    LEFT JOIN ${SCHEMAS.TITULACION}.historial_expedientes he ON e.id_expediente = he.id_expediente
    JOIN ${SCHEMAS.TITULACION}.citas c ON e.id_cita = c.id_cita
    ${whereString}
    GROUP BY 
        e.id_expediente, a.id, a.nombre, a.primer_apellido, a.segundo_apellido,
        car.id, car.nombre, m.tipo, e.id_status, m.nombre, 
        e.id_rev_ofic, e.id_rev_jefe, e.id_rev_acad, ep.fecha_examen, ep.aprobacion, m.nombre,
        ur.nombre, ur.apellido_paterno, m.id_modalidad
    ORDER BY e.fecha_inicio DESC, e.id_expediente
    LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const countQuery = `
      SELECT COUNT(DISTINCT e.id_expediente) as count
      FROM ${SCHEMAS.TITULACION}.expedientes e
      JOIN ${SCHEMAS.TITULACION}.citas c ON e.id_cita = c.id_cita
      ${whereString}
    `;

    const total = await fastify.pg.query(countQuery);

    return { 
      expedientes: expedientesResult.rows, 
      total: total.rows[0].count, 
      modalidades: modalidadesResult.rows, 
      responsables: responsablesResult.rows, 
      revisiones: revisionesResult.rows };
  } catch (error) {
    console.error(error);
    throw new Error("Error al obtener los expedientes de Examen Profesional");
  }
}

export async function reagendar_examen(
  fastify: FastifyInstance,
  id_expediente: number,
  id_alumno: string,
  id_usuario_accion: number,
  fecha_examen?: string
): Promise<void> {
  const client = await fastify.pg.connect();
  try {
    await client.query('BEGIN');

    // 1. Obtener el id_examen actual del expediente
    const expedienteResult = await client.query(
      `SELECT id_examen FROM ${SCHEMAS.TITULACION}.expedientes WHERE id_expediente = $1`,
      [id_expediente]
    );

    if (expedienteResult.rowCount === 0) {
      throw new Error('Expediente no encontrado.');
    }

    const id_examen_anterior = expedienteResult.rows[0].id_examen;

    // 3. Crear una nueva entrada en examen_profesional para el mismo alumno
    const nuevoExamenResult = await client.query(
      `INSERT INTO ${SCHEMAS.TITULACION}.examen_profesional (id_exa_alumno, fecha_examen, aprobacion) VALUES ($1, $2, NULL) RETURNING id_examen`,
      [id_alumno, fecha_examen || null]
    );
    const nuevo_id_examen = nuevoExamenResult.rows[0].id_examen;

    // 4. Actualizar el expediente para que apunte al nuevo examen
    await client.query(
      `UPDATE ${SCHEMAS.TITULACION}.expedientes SET id_examen = $1 WHERE id_expediente = $2`,
      [nuevo_id_examen, id_expediente]
    );

    // 5. Registrar en el historial
    const comentario = `Se solicitó reagendar el examen profesional. Se creó una nueva instancia de examen (ID: ${nuevo_id_examen}).`;
    await agregar_observacion_expediente_con_usuario(client, id_expediente, comentario, id_usuario_accion);

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error("Error al reagendar el examen:", error);
    throw new Error((error as Error).message || "Error al reagendar el examen profesional.");
  } finally {
    client.release();
  }
}