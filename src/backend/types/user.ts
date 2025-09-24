 export interface User {
    id_usuario: number;
    nombre: string;
    apellido_paterno?: string;
    apellido_materno?: string;
    turno?: 'M' | 'V';
    usuario?: string;
    password?: string;
    rol?: string;
}

export interface NewUser {
    nombre: string;
    apellido_paterno?: string;
    apellido_materno?: string;
    turno?: 'M' | 'V';
    usuario: string;
    password: string;
    rol: string;
}