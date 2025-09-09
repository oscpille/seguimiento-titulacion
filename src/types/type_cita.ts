export interface type_cita {
    id: number;
    fecha: string;
    horario: string;
    numero_cuenta: string;
    nombre: string;
    carrera: string;
    asistio: boolean;
    atentido_por: string;
    expediente_recibido: boolean;
    observaciones: string;
}

export interface query_citas {
    id?: number;
    fecha?: string;
    horario?: string;
    numero_cuenta?: string;
    nombre?: string;
    carrera?: string;
    asistio?: boolean;
    atentido_por?: string;
    expediente_recibido?: boolean;
    observaciones?: string;
    limit?: number;
}