import { FastifyInstance } from "fastify";
import { agregar_observacion_expediente_con_usuario, obtener_expedientes } from "./expedienteService";
import { SCHEMAS } from "../config/config";
export async function obtener_examenProfesional(
  fastify: FastifyInstance,
  page: number,
  limit: number,
  filters: { cuenta?: string, nombre?: string, primer_apellido?: string, segundo_apellido?: string, carrera?: string }
): Promise<{ expedientes: any; total: any; modalidades: any[], responsables: any[], revisiones: any[] }> {
  try {
    const offset = (page - 1) * limit;

    // Mostrar expedientes que tienen el estatus de 'Examen Profesional' (ID 7)
    let whereClauses = [`e.id_status = 7`];
    const params: (string | number)[] = [];
    let paramIndex = 1;

    if (filters.cuenta) {
      whereClauses.push(`a.id ILIKE $${paramIndex++}`);
      params.push(`%${filters.cuenta}%`);
    }
    if (filters.nombre) {
      whereClauses.push(`a.nombre ILIKE $${paramIndex++}`);
      params.push(`%${filters.nombre}%`);
    }
    if (filters.primer_apellido) {
      whereClauses.push(`a.primer_apellido ILIKE $${paramIndex++}`);
      params.push(`%${filters.primer_apellido}%`);
    }
    if (filters.segundo_apellido) {
      whereClauses.push(`a.segundo_apellido ILIKE $${paramIndex++}`);
      params.push(`%${filters.segundo_apellido}%`);
    }
    if (filters.carrera) {
      whereClauses.push(`car.id = $${paramIndex++}`);
      params.push(filters.carrera);
    }

    const whereString = `WHERE ${whereClauses.join(' AND ')}`;

    const modalidadesResult = await fastify.pg.query(`SELECT id_modalidad, nombre, tipo FROM ${SCHEMAS.TITULACION}.modalidades ORDER BY tipo, nombre`);
    const responsablesResult = await fastify.pg.query(`SELECT id_usuario, CONCAT(nombre, ' ', apellido_paterno) as nombre_completo FROM ${SCHEMAS.TITULACION}.usuarios WHERE rol IN ('oficinista', 'administrador') ORDER BY nombre_completo`);
    const revisionesResult = await fastify.pg.query(`SELECT id_revision, rev_estatus FROM ${SCHEMAS.TITULACION}.revision ORDER BY id_revision`);

    const selectFields = [
      'e.id_rev_ofic',
      'e.id_rev_jefe',
      'e.id_rev_acad',
      "to_char(ep.fecha_examen, 'YYYY-MM-DD') AS fecha_examen",
      'ep.aprobacion',
      `STRING_AGG(DISTINCT (he.fecha_hora::text || ' - ' || he.comentario), '; ') AS historial`
    ];

    const { expedientes, total } = await obtener_expedientes(fastify, page, limit, whereString, selectFields, params);

    return { 
      expedientes: expedientes, 
      total: total, 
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