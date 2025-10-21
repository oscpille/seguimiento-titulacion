# Seguimiento de Citas v2.0

Este es un sistema de seguimiento de citas diseñado para agendar y administrar citas de manera eficiente.

## Requisitos Previos

Para instalar y ejecutar este proyecto en un servidor, necesitarás tener instalado lo siguiente:

-   [Node.js](https://nodejs.org/) (se recomienda la versión LTS)
-   [npm](https://www.npmjs.com/) (generalmente se instala con Node.js)
-   [PostgreSQL](https://www.postgresql.org/) como sistema de gestión de bases de datos.

## Guía de Instalación

Sigue estos pasos para configurar el entorno de desarrollo y producción.

### 1. Clonar el Repositorio

```bash
git clone <URL-del-repositorio>
cd seguimiento-citas-V2.0
```

### 2. Instalar Dependencias

Instala todas las dependencias del proyecto definidas en el `package.json`.

```bash
npm install
```

### 3. Configuración de Variables de Entorno

El proyecto utiliza un archivo `.env` para manejar las variables de entorno. Crea un archivo llamado `.env` en la raíz del proyecto y complétalo con la siguiente información.

**Copia el siguiente contenido en tu archivo `.env`:**

```env
# Configuración del Servidor
PORT=3000

# Configuración de la Base de Datos PostgreSQL
PG_HOST=localhost
PG_PORT=5432
PG_USER=tu_usuario_de_postgres
PG_PASSWORD=tu_contraseña_de_postgres
PG_NAME=nombre_de_tu_base_de_datos

# Secreto para la Sesión
# ¡IMPORTANTE! Cambia esto por una cadena de caracteres larga y segura
SESSION_SECRET=tu_secreto_de_sesion_muy_seguro
```

**Notas:**
- Asegúrate de que la base de datos (`PG_NAME`) exista en tu servidor de PostgreSQL.
- Por seguridad, `SESSION_SECRET` debe ser una cadena de texto aleatoria y compleja.

### 4. Compilar el Proyecto

Este proyecto está escrito en TypeScript. Para producción, necesitas compilar los archivos `.ts` a `.js`.

```bash
npm run build
```

Esto creará una carpeta `dist` con los archivos de JavaScript compilados.

### 5. Iniciar el Servidor

Una vez que el proyecto ha sido compilado, puedes iniciar el servidor.

```bash
npm start
```

El servidor se ejecutará en el puerto que especificaste en el archivo `.env` (por defecto, `http://localhost:3000`).

## Desarrollo

Si deseas ejecutar el servidor en modo de desarrollo (con recarga automática al detectar cambios), puedes usar el siguiente comando:

```bash
npm run dev
```

Este comando utiliza `ts-node-dev` para ejecutar el servidor directamente desde los archivos TypeScript sin necesidad de una compilación manual previa.
# seguimiento-titulacion
