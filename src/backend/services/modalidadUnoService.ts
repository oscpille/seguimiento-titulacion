import { FastifyInstance } from "fastify";


export async function obtener_modalidadUno(
  fastify: FastifyInstance,
  page: number,
  limit: number,
  modalidad_tipo?: string
): Promise<{ modalidadUno: any; total: any; modalidades: any[], responsables: any[], formas_titulacion: any[] }> {
  try {
    const offset = (page - 1) * limit;

    const modalidadIds: { [key: string]: number[] } = {
      '1': [1, 74, 81, 127],
      '2': [6, 7, 10, 5, 8, 279],
      '3': [9, 278, 282, 280]
    };

    let whereClauses = ['c.asistio = TRUE', 'c.documentos_recibidos = TRUE', `(e.id_forma_titulacion IS NULL OR e.id_forma_titulacion NOT IN (1, 2, 3, 4, 5))`, `(e.id_modalidad IS NOT NULL OR e.id_responsable IS NOT NULL)`];

    if (modalidad_tipo && modalidadIds[modalidad_tipo]) {
      const ids = modalidadIds[modalidad_tipo];
      whereClauses.push(`e.id_modalidad IN (${ids.join(',')})`);
    }

    const whereString = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const modalidadesResult = await fastify.pg.query('SELECT id_modalidad, nombre, tipo FROM modalidades ORDER BY tipo, nombre');
    const responsablesResult = await fastify.pg.query("SELECT id_usuario, CONCAT(nombre, ' ', apellido_paterno) as nombre_completo FROM usuarios WHERE rol IN ('oficinista', 'administrador') ORDER BY nombre_completo");
    const formasTitulacionResult = await fastify.pg.query('SELECT id, proceso FROM forma_titulacion ORDER BY proceso');
    // Esta consulta es similar a obtener_expedientes pero filtrada para estos casos.
    const modalidadUnoResult = await fastify.pg.query(
      `SELECT
        e.id_expediente,
        a.id_alumno AS cuenta,
        CONCAT(a.nombre, ' ', a.apellido_paterno, ' ', COALESCE(a.apellido_materno, '')) AS nombre_completo,
        CONCAT(car.clave_carrera, ' - ', car.nombre) AS carrera,
        COALESCE(m.nombre, 'No asignada') AS tipo_modalidad,
        COALESCE(m.tipo, 'Inicio de trámite') AS opcion_titulacion,
        e.id_forma_titulacion,
        COALESCE(ft.proceso, 'No asignado') AS forma_titulacion,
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
    LEFT JOIN forma_titulacion ft ON e.id_forma_titulacion = ft.id
    LEFT JOIN historial_expedientes he ON e.id_expediente = he.id_expediente
    JOIN citas c ON e.id_cita = c.id_cita
    ${whereString}
    GROUP BY 
        e.id_expediente,
        a.id_alumno,
        a.nombre, a.apellido_paterno, a.apellido_materno,
        car.clave_carrera, car.nombre, m.tipo, e.estatus,
        m.nombre, e.id_forma_titulacion, ft.proceso, ur.nombre, ur.apellido_paterno
    ORDER BY e.fecha_inicio DESC, e.id_expediente
    LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    // Para el conteo total, necesitamos una subconsulta que refleje el GROUP BY de la consulta principal.
    const countQuery = `
      SELECT COUNT(DISTINCT e.id_expediente) as count
      FROM expedientes e
      JOIN citas c ON e.id_cita = c.id_cita
      ${whereString}
    `;

    const total = await fastify.pg.query(countQuery, []);

    return { 
      modalidadUno: modalidadUnoResult.rows, 
      total: total.rows[0].count, 
      modalidades: modalidadesResult.rows, 
      responsables: responsablesResult.rows,
      formas_titulacion: formasTitulacionResult.rows };
  } catch (error) {
    console.error(error);
    throw new Error("Error al obtener las Modalidades Uno");
  }
}
