export interface Alumno {
    id_alumno: string;
    nombre: string;
    apellido_paterno?: string;
    apellido_materno?: string;
    clave_carrera: string;
}

export interface NewAlumno {
    id_alumno: string;
    nombre: string;
    apellido_paterno?: string;
    apellido_materno?: string;
    clave_carrera: string;
}
