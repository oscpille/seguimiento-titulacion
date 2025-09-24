console.log("tabla_nuevas_solicitudes.js loaded");

// Mapas para almacenar las opciones de titulación por modalidad
const opcionesPorModalidad = new Map([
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
let todosLosResponsables = [];
let todasLasModalidades = []; // This will be populated from the API, but might not match the new options

let currentPage = 1;
let entriesPerPage = 10;

document.addEventListener('DOMContentLoaded', () => {
    const tablaSolicitudesBody = document.getElementById('tablaNuevaSolicitudBody');
    const entriesPerPageSelect = document.getElementById('entriesPerPage');

    async function cargarNuevasSolicitudes(page = 1, limit = 10) {
        console.log(`cargarNuevasSolicitudes called with page: ${page}, limit: ${limit}`);
        try {
            const res = await fetch(`/api/expedientes/nuevas_solicitudes?page=${page}&limit=${limit}`);
            if (!res.ok) {
                throw new Error(`Error HTTP: ${res.status}`);
            }
            const data = await res.json();
            
            // Guardar datos para los dropdowns
            // `todasLasModalidades` is needed to find the ID when saving.
            // This might fail if the names in `opcionesPorModalidad` don't match the names from the database.
            todasLasModalidades = data.modalidades; 
            todosLosResponsables = data.responsables;

            renderizarTabla(data.solicitudes, data.total, page, limit);
        } catch (error) {
            console.error('Error al cargar nuevas solicitudes:', error);
            tablaSolicitudesBody.innerHTML = `<tr><td colspan="10" class="text-center text-red-500">Error al cargar las solicitudes.</td></tr>`;
        }
    }

    function renderizarTabla(solicitudes, total, page, limit) {
        tablaSolicitudesBody.innerHTML = '';

        if (!solicitudes || solicitudes.length === 0) {
            tablaSolicitudesBody.innerHTML = `<tr><td colspan="10" class="text-center">No hay nuevas solicitudes.</td></tr>`;
            return;
        }

        const gruposModalidad = [...opcionesPorModalidad.keys()];
        const responsablesOptions = todosLosResponsables.map(r => `<option value="${r.nombre_completo}">${r.nombre_completo}</option>`).join('');
        const tipoModalidadOptionsHTML = gruposModalidad.map(grupo => `<option value="${grupo}">${grupo}</option>`).join('');

        const nombreModalidadOptionsHTML = (tipoSeleccionado) => {
            const opciones = opcionesPorModalidad.get(tipoSeleccionado) || [];
            return opciones.map(opt => `<option value="${opt}">${opt}</option>`).join('');
        };

        solicitudes.forEach(solicitud => {
            const row = document.createElement('tr');
            let opcionesNombreModalidadIniciales = '';
            if (solicitud.opcion_titulacion && solicitud.opcion_titulacion !== 'No asignada') {
                opcionesNombreModalidadIniciales = nombreModalidadOptionsHTML(solicitud.opcion_titulacion);
            }

            row.innerHTML = `
                <td class="border px-2 py-1">${solicitud.cuenta}</td>
                <td class="border px-2 py-1">${solicitud.nombre_completo}</td>
                <td class="border px-2 py-1">${solicitud.carrera}</td>
                <td class="border px-2 py-1"> <!-- Columna Modalidad (nombre) -->
                    <select class="w-full p-1 border rounded opcion-titulacion-select" data-initial-value="${solicitud.modalidad}" ${!opcionesNombreModalidadIniciales ? 'disabled' : ''}>
                         <option value="">Seleccionar...</option>
                         ${opcionesNombreModalidadIniciales}
                    </select>
                </td>
                <td class="border px-2 py-1"> <!-- Columna Opción de Titulación (tipo) -->
                    <select class="w-full p-1 border rounded tipo-modalidad-select" data-initial-value="${solicitud.opcion_titulacion}">
                        <option value="">Seleccionar...</option>
                        ${tipoModalidadOptionsHTML}
                    </select>
                </td>
                <td class="border px-2 py-1">
                    <select class="w-full p-1 border rounded responsable-select" data-initial-value="${solicitud.responsable}">
                        <option value="">Seleccionar...</option>
                        ${responsablesOptions}
                    </select>
                </td>
                <td class="border px-2 py-1">
                    <textarea class="w-full p-1 border rounded observacion-input" rows="2" placeholder="Añadir observación..."></textarea>
                </td>
                <td class="border px-2 py-1 text-center">
                    <button class="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded ver-observaciones-btn" data-id-alumno="${solicitud.cuenta}">Ver Observaciones</button>
                </td>
                <td class="border px-2 py-1 text-center">${solicitud.dias_transcurridos} días</td>
                <td class="border px-2 py-1 text-center">
                    <button class="bg-green-500 hover:bg-green-600 text-white px-2 py-1 rounded guardar-cambios-btn" data-id-expediente="${solicitud.id_expediente}">Guardar</button>
                </td>
            `;
            tablaSolicitudesBody.appendChild(row);
        });

        document.querySelectorAll('select[data-initial-value]').forEach(select => {
            const initialValue = select.getAttribute('data-initial-value');
            if (initialValue && initialValue !== 'No asignada' && initialValue !== 'Inicio de trámite' && initialValue !== 'No asignado') {
                select.value = initialValue;
            }
        });

        addEventListenersToRows();
        renderPaginationControls(total, page, limit);
    }

    function addEventListenersToRows() {
        document.querySelectorAll('.tipo-modalidad-select').forEach(select => {
            select.addEventListener('change', (e) => {
                const tipoSeleccionado = e.target.value;
                const row = e.target.closest('tr');
                const opcionSelect = row.querySelector('.opcion-titulacion-select');
                opcionSelect.innerHTML = '<option value="">Seleccionar...</option>';
                if (tipoSeleccionado) {
                    const opciones = opcionesPorModalidad.get(tipoSeleccionado) || [];
                    opcionSelect.innerHTML += opciones.map(opt => `<option value="${opt}">${opt}</option>`).join('');
                }
                opcionSelect.disabled = !tipoSeleccionado;
            });
        });

        document.querySelectorAll('.ver-observaciones-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const idAlumno = e.target.getAttribute('data-id-alumno');
                window.location.href = `/observaciones?id_alumno=${idAlumno}`;
            });
        });

        document.querySelectorAll('.guardar-cambios-btn').forEach(button => {
            button.addEventListener('click', async (e) => {
                const idExpediente = e.target.getAttribute('data-id-expediente');
                const row = e.target.closest('tr');
                const opcionTitulacion = row.querySelector('.opcion-titulacion-select').value;
                const tipoModalidad = row.querySelector('.tipo-modalidad-select').value;
                const responsable = row.querySelector('.responsable-select').value;
                const observacion = row.querySelector('.observacion-input').value;

                if (!tipoModalidad && !opcionTitulacion && !responsable && !observacion.trim()) {
                    alert('No hay cambios para guardar.');
                    return;
                }

                // WARNING: This might fail if the modality names in the new map don't exist in the database.
                // The backend expects an id_modalidad, which is found by matching the name.
                let idModalidad = null;
                if (opcionTitulacion) {
                    const modalidadEncontrada = todasLasModalidades.find(m => m.nombre === opcionTitulacion);
                    if (modalidadEncontrada) {
                        idModalidad = modalidadEncontrada.id_modalidad;
                    } else {
                        console.warn(`Modalidad "${opcionTitulacion}" not found in data from server. Saving with null id_modalidad.`);
                    }
                }

                try {
                    let changesSaved = false;
                    let observationSaved = false;

                    if (opcionTitulacion || responsable) {
                        const res = await fetch(`/api/expedientes/${idExpediente}`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ id_modalidad: idModalidad, opcion_titulacion: tipoModalidad, responsable: responsable }),
                        });
                        if (!res.ok) {
                            const errorData = await res.json();
                            throw new Error(errorData.message || 'Error al actualizar el expediente.');
                        }
                        changesSaved = true;
                    }

                    if (observacion.trim()) {
                        const resObs = await fetch(`/api/expedientes/${idExpediente}/observacion`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ comentario: observacion }),
                        });
                        if (!resObs.ok) {
                            const errorData = await resObs.json();
                            throw new Error(errorData.message || 'Error al guardar la observación.');
                        }
                        observationSaved = true;
                    }

                    if (changesSaved || observationSaved) {
                        alert('Cambios guardados correctamente.');
                        location.reload();
                    }

                } catch (error) {
                    console.error('Error:', error);
                    alert(`Error al guardar: ${error.message}`);
                }
            });
        });
    }

    function renderPaginationControls(total, page, limit) {
        const paginationControls = document.getElementById('paginationControls');
        if (!paginationControls) return;

        const totalPages = Math.ceil(total / limit);
        paginationControls.innerHTML = '';

        const info = document.createElement('div');
        info.innerText = `Mostrando ${((page - 1) * limit) + 1} a ${Math.min(page * limit, total)} de ${total} entradas`;
        paginationControls.appendChild(info);

        const buttons = document.createElement('div');
        buttons.className = 'flex';

        const prevButton = document.createElement('button');
        prevButton.innerText = 'Anterior';
        prevButton.className = 'px-3 py-1 border rounded mr-2';
        prevButton.disabled = page === 1;
        prevButton.addEventListener('click', () => {
            if (currentPage > 1) {
                currentPage--;
                cargarNuevasSolicitudes(currentPage, entriesPerPage);
            }
        });
        buttons.appendChild(prevButton);

        for (let i = 1; i <= totalPages; i++) {
            const pageButton = document.createElement('button');
            pageButton.innerText = i;
            pageButton.className = `px-3 py-1 border rounded mr-2 ${i === page ? 'bg-gray-800 text-white' : ''}`;
            pageButton.addEventListener('click', () => {
                currentPage = i;
                cargarNuevasSolicitudes(currentPage, entriesPerPage);
            });
            buttons.appendChild(pageButton);
        }

        const nextButton = document.createElement('button');
        nextButton.innerText = 'Siguiente';
        nextButton.className = 'px-3 py-1 border rounded';
        nextButton.disabled = page === totalPages;
        nextButton.addEventListener('click', () => {
            if (currentPage < totalPages) {
                currentPage++;
                cargarNuevasSolicitudes(currentPage, entriesPerPage);
            }
        });
        buttons.appendChild(nextButton);

        paginationControls.appendChild(buttons);
    }

    entriesPerPageSelect.addEventListener('change', (e) => {
        entriesPerPage = parseInt(e.target.value, 10);
        currentPage = 1; // Reset to first page
        cargarNuevasSolicitudes(currentPage, entriesPerPage);
    });

    cargarNuevasSolicitudes(currentPage, entriesPerPage);
});