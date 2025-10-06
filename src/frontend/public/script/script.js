// public/script.js

const loginView = document.getElementById('loginView');
const mainContent = document.getElementById('mainContent');
const loginButton = document.getElementById('loginButton');
const logoutButton = document.getElementById('logoutButton');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const userInfoSpan = document.getElementById('userInfo');
const navCitas = document.getElementById('navCitas');
const navExpedientes = document.getElementById('navExpedientes');
const citasView = document.getElementById('citasView');
const expedientesView = document.getElementById('expedientesView');
const citasTableBody = document.getElementById('citasTableBody');
const expedientesTableBody = document.getElementById('expedientesTableBody');
const currentDateSpan = document.getElementById('currentDate');
const messageBox = document.getElementById('messageBox');

const API_BASE_URL = 'http://localhost:3000/api';
let currentUser = null; // Almacena la información del usuario logueado

// --- Funciones de Utilidad ---

function showMessage(message, type = 'success') {
    messageBox.textContent = message;
    messageBox.className = `message-box show ${type}`;
    setTimeout(() => {
        messageBox.className = messageBox.className.replace('show', '');
    }, 3000);
}

function capitalize(s)
{
    return String(s[0]).toUpperCase() + String(s).slice(1);
}


function showView(viewId) {
    document.querySelectorAll('.content-view').forEach(view => {
        view.classList.add('hidden');
    });
    document.getElementById(viewId).classList.remove('hidden');

    document.querySelectorAll('.nav-button').forEach(button => {
        button.classList.remove('bg-blue-200');
    });
    
    //document.getElementById(`nav${viewId.replace('View', '')}`).classList.add('bg-blue-200');
    document.getElementById(`nav${capitalize(viewId.replace('View', ''))}`).classList.add('bg-blue-200');
}

function getCurrentDateFormatted() {
    const today = new Date();
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return today.toLocaleDateString('es-ES', options);
}

// --- Autenticación ---

// Esta función verifica si hay una sesión activa en el backend
async function checkSession() {
    try {
        // Hacemos una petición a un endpoint protegido que nos devuelva el usuario
        const response = await fetch('/api/session'); // Necesitarás crear este endpoint
        if (!response.ok) {
            return null;
        }
        const userData = await response.json();
        return userData.user;
    } catch (error) {
        console.error('Error checking session:', error);
        return null;
    }
}

async function handleLogin() {
    const username = usernameInput.value;
    const password = passwordInput.value;

    try {
        // El backend ahora usa un formulario, no JSON
        const formData = new URLSearchParams();
        formData.append('username', username);
        formData.append('password', password);

        const response = await fetch(`/api/login`, { // No es necesario el API_BASE_URL si es el mismo origen
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: formData,
        });

        if (response.ok) {
            // La sesión la maneja el backend con cookies. Solo necesitamos recargar.
            const data = await response.json();
            currentUser = data.user;
            renderApp();
            showMessage('Sesión iniciada correctamente', 'success');
        } else {
            const errorData = await response.json();
            showMessage(errorData.message || 'Error en el login', 'error');
        }
    } catch (error) {
        console.error('Error durante el login:', error);
        showMessage('Error de conexión. Inténtalo de nuevo.', 'error');
    }
}

async function handleLogout() {
    await fetch('/api/logout'); // Llama al endpoint de logout del backend
    currentUser = null;
    renderApp();
    showMessage('Sesión cerrada.', 'success');
}

// --- Carga y Renderizado de Datos ---

/**
 * Función genérica para hacer peticiones fetch a la API.
 * @param {string} endpoint - El endpoint de la API al que llamar (ej. '/appointments').
 * @param {RequestInit} options - Opciones para la petición fetch.
 * @returns {Promise<any>} - La respuesta JSON de la API.
 */
async function fetchFromAPI(endpoint, options = {}) {
    try {
        const defaultHeaders = {
            'Content-Type': 'application/json',
        };

        const config = {
            ...options,
            headers: {
                ...defaultHeaders,
                ...options.headers,
            },
        };

        const response = await fetch(endpoint, config); // No es necesario API_BASE_URL

        if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
                // Token inválido o sesión expirada
                handleLogout();
                throw new Error('Sesión expirada. Por favor, inicie sesión de nuevo.');
            }
            const errorData = await response.json();
            throw new Error(errorData.message || `Error en el endpoint ${endpoint}`);
        }
        // Si la respuesta es un redirect (ej. a /login), fetch no lo sigue por defecto en peticiones API.
        if (response.redirected) {
            window.location.href = response.url;
        }
        return response.json(); // Asume que siempre devuelve JSON si no hay error
    } catch (error) {
        console.error(`Error en fetchFromAPI (${endpoint}):`, error);
        showMessage(error.message, 'error');
        return []; // Devuelve un array vacío para evitar errores de renderizado
    }
}

async function renderCitas() {
    citasTableBody.innerHTML = '';
    // Ahora la API se encarga de filtrar por fecha, ya no es necesario hacerlo aquí.
    const appointmentsData = await fetchFromAPI('/api/citas'); 

    if (appointmentsData.length === 0) {
        citasTableBody.innerHTML = `<tr><td colspan="10" class="py-4 text-center text-gray-500">No hay citas para hoy.</td></tr>`;
        return;
    }

    appointmentsData.forEach(appointment => {
        const row = document.createElement('tr');
        row.className = 'hover:bg-gray-50';

        const sustentanteVinoChecked = appointment.sustentanteVino ? 'checked' : '';
        const documentacionRecibidaChecked = appointment.documentacionRecibida ? 'checked' : '';
        const disabledAttr = currentUser.role === 'secretario' || currentUser.role === 'administrador' ? '' : 'disabled';
        const readOnlyAttr = currentUser.role === 'secretario' || currentUser.role === 'administrador' ? '' : 'readonly';

        row.innerHTML = `
            <td class="py-3 px-4 whitespace-nowrap">${appointment.fecha}</td>
            <td class="py-3 px-4 whitespace-nowrap">${appointment.horario}</td>
            <td class="py-3 px-4 whitespace-nowrap font-medium">${appointment.numeroCuenta}</td>
            <td class="py-3 px-4 whitespace-nowrap">${appointment.nombreAlumno}</td>
            <td class="py-3 px-4 whitespace-nowrap">${appointment.carrera}</td>
            <td class="py-3 px-4 text-center">
                <input type="checkbox" data-id="${appointment.id}" data-field="sustentanteVino" class="form-checkbox h-5 w-5 text-blue-600 rounded-md cursor-pointer" ${sustentanteVinoChecked} ${disabledAttr}>
            </td>
            <td class="py-3 px-4 whitespace-nowrap">
                <input type="text" data-id="${appointment.id}" data-field="quienAtendio" class="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-400" value="${appointment.quienAtendio || ''}" ${readOnlyAttr}>
            </td>
            <td class="py-3 px-4 text-center">
                <input type="checkbox" data-id="${appointment.id}" data-field="documentacionRecibida" class="form-checkbox h-5 w-5 text-green-600 rounded-md cursor-pointer" ${documentacionRecibidaChecked} ${disabledAttr}>
            </td>
            <td class="py-3 px-4">
                <textarea data-id="${appointment.id}" data-field="observaciones" rows="2" class="w-full p-2 border border-gray-300 rounded-md resize-y focus:outline-none focus:ring-1 focus:ring-blue-400" ${readOnlyAttr}>${appointment.observaciones || ''}</textarea>
            </td>
            <td class="py-3 px-4 text-center">
                ${(currentUser.role === 'secretario' || currentUser.role === 'administrador') && appointment.documentacionRecibida ?
                    `<button data-id="${appointment.id}" class="btn-register-expediente bg-green-500 hover:bg-green-600 text-white text-sm py-1 px-3 rounded-md shadow-sm transform transition-transform duration-200 hover:scale-105" title="Registrar expediente">
                        Registrar Expediente
                    </button>` : ''
                }
            </td>
        `;
        citasTableBody.appendChild(row);
    });

    attachCitasEventListeners();
}

async function renderExpedientes() {
    expedientesTableBody.innerHTML = '';
    const expedientesData = await fetchFromAPI('/api/expedientes');

    if (expedientesData.length === 0) {
        expedientesTableBody.innerHTML = `<tr><td colspan="6" class="py-4 text-center text-gray-500">No hay expedientes registrados.</td></tr>`;
        return;
    }

    const modalidades = ['No Clasificado', 'Por Tesis', 'Por Proyecto', 'Por Examen General'];

    expedientesData.forEach(expediente => {
        const row = document.createElement('tr');
        row.className = 'hover:bg-gray-50';

        const disabledAttr = currentUser.role === 'oficinista' || currentUser.role === 'administrador' ? '' : 'disabled';
        const readOnlyAttr = currentUser.role === 'oficinista' || currentUser.role === 'administrador' ? '' : 'readonly';

        let optionsHtml = modalidades.map(mod =>
            `<option value="${mod}" ${expediente.modalidadTitulacion === mod ? 'selected' : ''}>${mod}</option>`
        ).join('');

        row.innerHTML = `
            <td class="py-3 px-4 whitespace-nowrap font-medium">${expediente.numeroCuenta}</td>
            <td class="py-3 px-4 whitespace-nowrap">${expediente.nombreAlumno}</td>
            <td class="py-3 px-4 whitespace-nowrap">${expediente.carrera}</td>
            <td class="py-3 px-4">
                <select data-id="${expediente.id}" data-field="modalidadTitulacion" class="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-green-400" ${disabledAttr}>
                    ${optionsHtml}
                </select>
            </td>
            <td class="py-3 px-4">
                <textarea data-id="${expediente.id}" data-field="observacionesExpediente" rows="2" class="w-full p-2 border border-gray-300 rounded-md resize-y focus:outline-none focus:ring-1 focus:ring-green-400" ${readOnlyAttr}>${expediente.observacionesExpediente || ''}</textarea>
            </td>
            <td class="py-3 px-4 text-center">
                ${(currentUser.role === 'oficinista' || currentUser.role === 'administrador') ?
                    `<button data-id="${expediente.id}" class="btn-update-expediente bg-blue-500 hover:bg-blue-600 text-white text-sm py-1 px-3 rounded-md shadow-sm transform transition-transform duration-200 hover:scale-105" title="Guardar cambios">
                        Guardar
                    </button>` : ''
                }
            </td>
        `;
        expedientesTableBody.appendChild(row);
    });

    attachExpedientesEventListeners();
}

// --- Event Listeners ---

function attachCitasEventListeners() {
    citasTableBody.querySelectorAll('input[type="checkbox"], input[type="text"], textarea').forEach(input => {
        if (currentUser.role === 'secretario' || currentUser.role === 'administrador') {
            input.addEventListener('change', async (e) => {
                const id = e.target.dataset.id;
                const field = e.target.dataset.field;
                let value;

                if (e.target.type === 'checkbox') {
                    value = e.target.checked;
                } else {
                    value = e.target.value;
                }

                // Auto-rellenar quienAtendio si se marca sustentanteVino y está vacío
                if (field === 'sustentanteVino' && value === true && !document.querySelector(`input[data-id="${id}"][data-field="quienAtendio"]`).value) {
                    const quienAtendioInput = document.querySelector(`input[data-id="${id}"][data-field="quienAtendio"]`);
                    if (quienAtendioInput) {
                        quienAtendioInput.value = currentUser.name;
                        // Forzar la actualización del campo quienAtendio también
                        await updateAppointment(id, { [field]: value, quienAtendio: currentUser.name });
                        return; // Salir para evitar doble actualización
                    }
                }

                await updateAppointment(id, { [field]: value });
            });
        }
    });

    citasTableBody.querySelectorAll('.btn-register-expediente').forEach(button => {
        if (currentUser.role === 'secretario' || currentUser.role === 'administrador') {
            button.addEventListener('click', async (e) => {
                const citaId = e.target.dataset.id;
                await registerExpediente(citaId);
            });
        }
    });
}

function attachExpedientesEventListeners() {
    expedientesTableBody.querySelectorAll('select, textarea').forEach(input => {
        if (currentUser.role === 'oficinista' || currentUser.role === 'administrador') {
            input.addEventListener('change', async (e) => {
                const id = e.target.dataset.id;
                const field = e.target.dataset.field;
                const value = e.target.value;
                await updateExpediente(id, { [field]: value });
            });
        }
    });

    expedientesTableBody.querySelectorAll('.btn-update-expediente').forEach(button => {
        if (currentUser.role === 'oficinista' || currentUser.role === 'administrador') {
            button.addEventListener('click', async (e) => {
                const id = e.target.dataset.id;
                const row = e.target.closest('tr');
                const modalidad = row.querySelector(`select[data-id="${id}"][data-field="modalidadTitulacion"]`).value;
                const observaciones = row.querySelector(`textarea[data-id="${id}"][data-field="observacionesExpediente"]`).value;
                await updateExpediente(id, { modalidadTitulacion: modalidad, observacionesExpediente: observaciones });
            });
        }
    });
}


async function updateAppointment(id, updateData) {
    try {
        const response = await fetch(`/api/citas/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(updateData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Error al actualizar cita');
        }
        showMessage('Cita actualizada correctamente', 'success');
        renderCitas(); // Volver a renderizar para asegurar la consistencia
    } catch (error) {
        console.error('Error updating appointment:', error);
        showMessage(error.message || 'Error al actualizar la cita.', 'error');
    }
}

async function registerExpediente(citaId) {
    try {
        const response = await fetch(`/api/expedientes`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ citaId }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Error al registrar expediente');
        }
        showMessage('Expediente registrado correctamente', 'success');
        renderCitas(); // Actualizar vista de citas si se registra el expediente
        renderExpedientes(); // Asegurarse de que el expediente aparezca en la otra vista
    } catch (error) {
        console.error('Error registering expediente:', error);
        showMessage(error.message || 'Error al registrar el expediente.', 'error');
    }
}

async function updateExpediente(id, updateData) {
    try {
        const response = await fetch(`/api/expedientes/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(updateData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Error al actualizar expediente');
        }
        showMessage('Expediente actualizado correctamente', 'success');
        renderExpedientes(); // Volver a renderizar para asegurar la consistencia
    } catch (error) {
        console.error('Error updating expediente:', error);
        showMessage(error.message || 'Error al actualizar el expediente.', 'error');
    }
}


// --- Lógica Principal de Renderizado de la App ---

async function renderApp() {
    currentUser = await checkSession();

    if (currentUser) {
        loginView.classList.add('hidden');
        mainContent.classList.remove('hidden');
        userInfoSpan.textContent = `Usuario: ${currentUser.nombre} (${currentUser.rol.charAt(0).toUpperCase() + currentUser.rol.slice(1)})`;

        currentDateSpan.textContent = getCurrentDateFormatted();

        // Habilitar botones de navegación según el rol
        const canViewCitas = currentUser.role === 'secretario' || currentUser.role === 'administrador';
        const canViewExpedientes = currentUser.role === 'oficinista' || currentUser.role === 'administrador';

        navCitas.classList.toggle('hidden', !canViewCitas);
        navExpedientes.classList.toggle('hidden', !canViewExpedientes);

/*
        // Decidir qué vista mostrar basado en la URL actual
        const path = window.location.pathname;

        if (path.startsWith('/citas_recibidas') && canViewCitas) {
            renderCitas();
            showView('citasView');
        } else if (path.startsWith('/nuevas_solicitudes') && canViewExpedientes) { // Asumiendo esta URL para expedientes
            renderExpedientes();
            showView('expedientesView');
        } else {
            // Vista por defecto (home) si la URL no coincide o es '/'
            // O redirigir a la primera vista disponible para el rol
            if (canViewCitas) {
                showView('citasView', '/citas_recibidas');
            } else if (canViewExpedientes) {
                showView('expedientesView', '/nuevas_solicitudes');
            }
        }
*/


    } else {
        loginView.classList.remove('hidden');
        mainContent.classList.add('hidden');
    }
}

// --- Event Listeners Globales ---
/*
loginButton.addEventListener('click', handleLogin);
logoutButton.addEventListener('click', handleLogout);
navCitas.addEventListener('click', function(){ 
    renderCitas();
    showView('citasView')}
);
navExpedientes.addEventListener('click',async function(){
    renderExpedientes();    
    showView('expedientesView')} 
);
*/

// Inicializar la aplicación al cargar la página
document.addEventListener('DOMContentLoaded', renderApp);