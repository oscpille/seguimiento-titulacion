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

async function handleLogin() {
    const username = usernameInput.value;
    const password = passwordInput.value;

    try {
        const response = await fetch(`${API_BASE_URL}/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password }),
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('authToken', data.token);
            localStorage.setItem('userRole', data.role);
            localStorage.setItem('userName', data.name);
            currentUser = { role: data.role, name: data.name };
            renderApp();
            showMessage('Sesión iniciada correctamente', 'success');
        } else {
            showMessage(data.message || 'Error en el login', 'error');
        }
    } catch (error) {
        console.error('Error durante el login:', error);
        showMessage('Error de conexión. Inténtalo de nuevo.', 'error');
    }
}

function handleLogout() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('userRole');
    localStorage.removeItem('userName');
    currentUser = null;
    renderApp();
    showMessage('Sesión cerrada.', 'success');
}

// --- Carga y Renderizado de Datos ---

async function fetchAppointments() {
    try {
        const token = localStorage.getItem('authToken');
        const response = await fetch(`${API_BASE_URL}/appointments`, {
            headers: {
                'X-Auth-Token': token,
            },
        });
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Error al cargar citas');
        }
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching appointments:', error);
        showMessage(error.message || 'Error al cargar las citas.', 'error');
        return [];
    }
}

async function fetchExpedientes() {
    try {
        const token = localStorage.getItem('authToken');
        const response = await fetch(`${API_BASE_URL}/expedientes`, {
            headers: {
                'X-Auth-Token': token,
            },
        });
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Error al cargar expedientes');
        }
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching expedientes:', error);
        showMessage(error.message || 'Error al cargar los expedientes.', 'error');
        return [];
    }
}

async function renderCitas() {
    citasTableBody.innerHTML = '';
    const appointmentsData = await fetchAppointments();
    const today = new Date().toISOString().slice(0, 10); // Formato YYYY-MM-DD

    const appointmentsForToday = appointmentsData.filter(app => app.fecha === today);

    if (appointmentsForToday.length === 0) {
        citasTableBody.innerHTML = `<tr><td colspan="10" class="py-4 text-center text-gray-500">No hay citas para hoy.</td></tr>`;
        return;
    }

    appointmentsForToday.forEach(appointment => {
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
    const expedientesData = await fetchExpedientes();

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
        const token = localStorage.getItem('authToken');
        const response = await fetch(`${API_BASE_URL}/appointments/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'X-Auth-Token': token,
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
        const token = localStorage.getItem('authToken');
        const response = await fetch(`${API_BASE_URL}/expedientes`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Auth-Token': token,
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
        const token = localStorage.getItem('authToken');
        const response = await fetch(`${API_BASE_URL}/expedientes/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'X-Auth-Token': token,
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

function renderApp() {
    const authToken = localStorage.getItem('authToken');
    const userRole = localStorage.getItem('userRole');
    const userName = localStorage.getItem('userName');

    if (authToken && userRole && userName) {
        currentUser = { role: userRole, name: userName };
        loginView.classList.add('hidden');
        mainContent.classList.remove('hidden');
        userInfoSpan.textContent = `Usuario: ${userName} (${userRole.charAt(0).toUpperCase() + userRole.slice(1)})`;

        currentDateSpan.textContent = getCurrentDateFormatted();

        // Control de visibilidad de los menús y vistas
        if (userRole === 'secretario' || userRole === 'administrador') {
            navCitas.classList.remove('hidden');
            renderCitas();
            showView('citasView');
        } else {
            navCitas.classList.add('hidden');
        }

        if (userRole === 'oficinista' || userRole === 'administrador') {
            navExpedientes.classList.remove('hidden');
            renderExpedientes();
            // Si el secretario no tiene vista de citas, mostramos expedientes por defecto
            if (userRole === 'oficinista') {
                 showView('expedientesView');
            }
        } else {
            navExpedientes.classList.add('hidden');
        }

        // Si el usuario es administrador, puede ver ambas y se muestra citas por defecto
        if (userRole === 'administrador') {
            navCitas.classList.remove('hidden');
            navExpedientes.classList.remove('hidden');
            //renderCitas();
            //renderExpedientes(); // Precargar también expedientes
            showView('citasView'); // Muestra citas por defecto para admin
        }


    } else {
        loginView.classList.remove('hidden');
        mainContent.classList.add('hidden');
    }
}

// --- Event Listeners Globales ---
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

// Inicializar la aplicación al cargar la página
document.addEventListener('DOMContentLoaded', renderApp);