import { FastifyInstance } from "fastify";
import { getIdByFullName } from "./userService";

export async function actualizar_expediente(fastify: FastifyInstance, id_expediente: number, id_modalidad: number | null, responsable: string | null, estatus: string | null): Promise<void> {
  try {
    let id_responsable = null;
    if (responsable) {
      // Usamos la función centralizada de userService
      id_responsable = await getIdByFullName(fastify, responsable);
      if (!id_responsable) {
        // Lanzamos un error si el responsable no se encuentra para evitar asignaciones silenciosas a null
        throw new Error(`Responsable con nombre "${responsable}" no encontrado.`);
      }
    }

    const result = await fastify.pg.query(
      `UPDATE expedientes SET id_modalidad = $1, id_responsable = $2, estatus = $3 WHERE id_expediente = $4`,
      [id_modalidad, id_responsable, estatus, id_expediente]
    );

    if (result.rowCount === 0) {
      throw new Error(`Expediente con id ${id_expediente} no encontrado.`);
    }

  } catch (error) {
    console.error(error);
    // Propagamos el mensaje de error original si es una instancia de Error
    const errorMessage = error instanceof Error ? error.message : "Error al actualizar el expediente";
    throw new Error(errorMessage);
  }
}

export async function agregar_observacion_expediente(fastify: FastifyInstance, id_expediente: number, comentario: string, id_usuario: number): Promise<any> {
  try {
    // Obtenemos el id_alumno para mantener la consistencia en la tabla de historial
    const expedienteResult = await fastify.pg.query(`SELECT id_alumno FROM expedientes WHERE id_expediente = $1`, [id_expediente]);
    if (expedienteResult.rowCount === 0) {
      throw new Error(`Expediente con id ${id_expediente} no encontrado.`);
    }
    const id_alumno = expedienteResult.rows[0].id_alumno;

    const result = await fastify.pg.query(
      `INSERT INTO historial_expedientes (id_expediente, id_alumno, accion, comentario, id_usuario_accion)
       VALUES ($1, $2, 'Observación', $3, $4)
       RETURNING id_historial`,
      [id_expediente, id_alumno, comentario, id_usuario]
    );
    console.log('Insert result:', result);
    return result;
  } catch (error) {
    console.error("Error al agregar observación al expediente:", error);
    throw new Error("Error al agregar observación al expediente");
  }
}


export async function obtener_nuevas_solicitudes(
  fastify: FastifyInstance,
  page: number,
  limit: number
): Promise<{ solicitudes: any; total: any; modalidades: any[], responsables: any[] }> {
  try {
    const offset = (page - 1) * limit;
    // Obtener todas las modalidades y responsables para los dropdowns
    const modalidadesResult = await fastify.pg.query('SELECT id_modalidad, tipo as nombre, nombre as tipo FROM modalidades ORDER BY tipo, nombre');
    const responsablesResult = await fastify.pg.query("SELECT id_usuario, CONCAT(nombre, ' ', apellido_paterno) as nombre_completo FROM usuarios WHERE rol IN ('oficinista', 'administrador') ORDER BY nombre_completo");
    // Una "Nueva Solicitud" es un expediente que aún no tiene modalidad o responsable asignado.
    // Esta consulta es similar a obtener_expedientes pero filtrada para estos casos.
    const solicitudesResult = await fastify.pg.query(
      `SELECT
        e.id_expediente,
        a.id_alumno AS cuenta,
        CONCAT(a.nombre, ' ', a.apellido_paterno, ' ', COALESCE(a.apellido_materno, '')) AS nombre_completo,
        CONCAT(car.clave_carrera, ' - ', car.nombre) AS carrera,
        COALESCE(m.nombre, 'No asignada') AS modalidad, -- Correcto: El grupo de modalidad.
        COALESCE(m.tipo, 'Inicio de trámite') AS opcion_titulacion, -- Correcto: La opción específica. e.estatus se usa para el estado general, no para el nombre de la opción.
        COALESCE(CONCAT(ur.nombre, ' ', ur.apellido_paterno), 'No asignado') AS responsable,
        -- Historial concatenado
        STRING_AGG(
         CASE
             WHEN he.fecha_hora IS NOT NULL AND he.accion IS NOT NULL THEN
                 he.fecha_hora::text || ' - ' || he.accion
             ELSE
                 NULL  -- o una cadena vacía '', dependiendo de cómo quieras manejar los casos sin historial
         END,
         '; ' ORDER BY he.fecha_hora) AS historial,
        COALESCE(EXTRACT(DAY FROM NOW() - e.fecha_inicio), 0) AS dias_transcurridos,
        a.id_alumno -- Se necesita para el botón de observaciones
    FROM expedientes e
    JOIN alumnos a ON e.id_alumno = a.id_alumno
    JOIN carreras car ON a.clave_carrera = car.clave_carrera
    LEFT JOIN modalidades m ON e.id_modalidad = m.id_modalidad
    LEFT JOIN usuarios ur ON e.id_responsable = ur.id_usuario
    LEFT JOIN historial_expedientes he ON e.id_expediente = he.id_expediente
    JOIN citas c ON e.id_cita = c.id_cita
    WHERE c.asistio = TRUE AND c.documentos_recibidos = TRUE
    -- Opcional: filtrar explícitamente por lo que se considera "nuevo"
    -- AND (e.id_modalidad IS NULL OR e.id_responsable IS NULL)
    GROUP BY
        e.id_expediente,
        a.id_alumno,
        a.nombre, a.apellido_paterno, a.apellido_materno,
        car.clave_carrera, car.nombre, m.tipo,
        m.nombre, ur.nombre, ur.apellido_paterno
    ORDER BY e.fecha_inicio DESC
    LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const total = await fastify.pg.query(
      `SELECT COUNT(*) AS count
       FROM expedientes e
       JOIN citas c ON e.id_cita = c.id_cita
       WHERE c.asistio = TRUE AND c.documentos_recibidos = TRUE
       -- Opcional: Alinear el conteo con el filtro de "nuevas"
       -- AND (e.id_modalidad IS NULL OR e.id_responsable IS NULL)`
    );

    return { 
      solicitudes: solicitudesResult.rows, 
      total: total.rows[0].count, 
      modalidades: modalidadesResult.rows, 
      responsables: responsablesResult.rows };
  } catch (error) {
    console.error(error);
    throw new Error("Error al obtener las nuevas solicitudes");
  }
}

const opcionesMap = new Map<string, string[]>([
    ['Mod 1: TE y RO', [
    'Tesis o Tesina y Exámen Profesional',
    'Tesina',
    'Tesis',
    'Investigación'
  ]],
  ['Mod 2: TE sin RO', [
    'Actividad de Apoyo a la Docencia',
    'Trabajo Profesional',
    'Servicio Social',
    'Actividad de Investigación en su Alternativa de Artículo Académico',
    'Actividad de Investigación en su Alternativa de Tésis o Tesina',
    'Totalidad de Créditos y Alto Nivel Académico'
  ]],
  ['Mod 3: Sin TE ni RO', [
    'Estudios en Posgrado',
    'Ampliación y Profundización de Conocimientos',
    'Ampliación y Profundización de Conocimientos en su Alternativa de Cursos o Diplomados de Educación Continua',
    'Ampliación y Profundización de Conocimientos en su Alternativa de Semestre Adicional'
  ]]
]);
