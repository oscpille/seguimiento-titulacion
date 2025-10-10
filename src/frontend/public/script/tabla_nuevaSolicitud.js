console.log("tabla_nuevas_solicitudes.js loaded");

// Mapas para almacenar las opciones de titulación por modalidad
let opcionesPorModalidad = new Map();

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
            
            todasLasModalidades = data.modalidades; 
            todosLosResponsables = data.responsables;

            // Construir el mapa de opciones desde los datos del servidor
            opcionesPorModalidad.clear();
            todasLasModalidades.forEach(mod => {
                // La clave debe ser el GRUPO (tipo), y el valor las OPCIONES (nombre)
                if (!opcionesPorModalidad.has(mod.tipo)) {
                    opcionesPorModalidad.set(mod.tipo, []);
                }
                opcionesPorModalidad.get(mod.tipo).push({ id: mod.id_modalidad, nombre: mod.nombre });
            });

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

        const gruposModalidad = [...opcionesPorModalidad.keys()].sort();
        const responsablesOptions = todosLosResponsables.map(r => `<option value="${r.nombre_completo}">${r.nombre_completo}</option>`).join('');
        const tipoModalidadOptionsHTML = gruposModalidad.map(grupo => `<option value="${grupo}">${grupo}</option>`).join('');


        solicitudes.forEach(solicitud => {
            const row = document.createElement('tr');

            row.innerHTML = `
                <td class="border px-2 py-1">${solicitud.cuenta}</td>
                <td class="border px-2 py-1">${solicitud.nombre_completo}</td>
                <td class="border px-2 py-1">${solicitud.carrera}</td>
                <td class="border px-2 py-1"> <!-- Columna Modalidad (grupo) -->
                    <select class="w-full p-1 border rounded tipo-modalidad-select" data-initial-value="${solicitud.tipo_modalidad}">
                        <option value="">Seleccionar...</option>
                        ${tipoModalidadOptionsHTML}
                    </select>
                </td>
                <td class="border px-2 py-1"> <!-- Columna Modalidad (nombre específico) -->
                    <select class="w-full p-1 border rounded opcion-titulacion-select" data-initial-value="${solicitud.opcion_titulacion}">
                         <option value="">Seleccionar...</option>
                         <!-- Opciones se llenan dinámicamente -->
                    </select>
                </td>
                <td class="border px-2 py-1">
                    <select class="w-full p-1 border rounded responsable-select" data-initial-value="${solicitud.responsable}">
                        <option value="">Seleccionar...</option>
                        ${responsablesOptions}
                    </select>
                </td>
                <td class="border px-2 py-1">
                    <input type="text" class="w-full p-1 border rounded observacion-input" placeholder="Añadir observación..." readonly style="cursor: pointer; background-color: #f9f9f9;">
                </td>
                <td class="border px-2 py-1 text-center">
                    <button class="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded ver-historial-btn" data-id-alumno="${solicitud.cuenta}">Historial</button>
                </td>
                <td class="border px-2 py-1 text-center">${solicitud.dias_transcurridos} días</td>
                <td class="border px-2 py-1 text-center">
                    <button class="bg-green-500 hover:bg-green-600 text-white px-2 py-1 rounded guardar-cambios-btn" data-id-expediente="${solicitud.id_expediente}">Guardar</button>
                </td>
            `;
            tablaSolicitudesBody.appendChild(row);
        });

        addEventListenersToRows();
        renderPaginationControls(total, page, limit);
    }

    document.getElementById('tablaNuevaSolicitudBody').addEventListener('click', function(e) {
        // Listener para el modal de observaciones
        if (e.target && e.target.classList.contains('observacion-input')) {
            const row = e.target.closest('tr');
            const idExpediente = row.querySelector('.guardar-cambios-btn').getAttribute('data-id-expediente');
            const idAlumno = row.querySelector('.ver-historial-btn').getAttribute('data-id-alumno');
            window.openObservacionModal({ idExpediente, idAlumno });
        }
    });


    function addEventListenersToRows() {
        document.querySelectorAll('.tipo-modalidad-select').forEach(tipoSelect => {
            const row = tipoSelect.closest('tr');
            const opcionSelect = row.querySelector('.opcion-titulacion-select');

            function actualizarOpcionesModalidad(isInitialLoad = false) {
                const tipoSeleccionado = tipoSelect.value;
                const opciones = opcionesPorModalidad.get(tipoSeleccionado) || [];
                opcionSelect.innerHTML = '<option value="">Seleccionar...</option>';
                opciones.forEach(opt => {
                    opcionSelect.innerHTML += `<option value="${opt.nombre}">${opt.nombre}</option>`;
                });
                if (isInitialLoad) {
                    const initialValue = opcionSelect.getAttribute('data-initial-value');
                    if (initialValue && initialValue !== 'No asignada' && initialValue !== 'Inicio de trámite' && initialValue !== 'No asignado' && initialValue !== 'null' && initialValue !== null) {
                        opcionSelect.value = initialValue;
                    }
                }
            }

            // Asegurarse de que el valor inicial del grupo de modalidad esté seleccionado
            const initialTipoValue = tipoSelect.getAttribute('data-initial-value');
            if (initialTipoValue && initialTipoValue !== 'No asignada' && initialTipoValue !== 'Inicio de trámite') {
                tipoSelect.value = initialTipoValue;
            }

            // Actualizar al cambiar y al cargar
            tipoSelect.addEventListener('change', () => actualizarOpcionesModalidad(false));
            actualizarOpcionesModalidad(true); // Llenar al inicio
        });

        // Asegurarse de que todos los selects estáticos tengan el valor correcto
        document.querySelectorAll('.responsable-select').forEach(select => {
            const initialValue = select.getAttribute('data-initial-value');
            // Si hay un valor inicial y no es "No asignado", lo seleccionamos.
            if (initialValue && initialValue !== 'No asignado' && initialValue.trim() !== '') {
                select.value = initialValue;
            } else {
                select.value = ""; // De lo contrario, "Seleccionar..."
            }
        });

        document.querySelectorAll('.ver-historial-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const idAlumno = e.target.getAttribute('data-id-alumno');
                window.location.href = `/historial?id_alumno=${idAlumno}`;
            });
        });

        document.querySelectorAll('.guardar-cambios-btn').forEach(button => {
            button.addEventListener('click', async (e) => {
                const idExpediente = e.target.getAttribute('data-id-expediente');
                const row = e.target.closest('tr');
                const opcionTitulacion = row.querySelector('.opcion-titulacion-select').value;
                const responsable = row.querySelector('.responsable-select').value;
                const observacionTextarea = row.querySelector('.observacion-input');
                const observacion = observacionTextarea.value;
                const idTipoObservacion = observacionTextarea.dataset.idTipoObservacion;
                
                if (!opcionTitulacion && !responsable && !observacion.trim()) {
                    alert('No hay cambios para guardar.');
                    return;
                }

                let idModalidad = null;
                if (opcionTitulacion) {
                    // Buscar la modalidad por su nombre (la opción específica) para obtener el ID correcto
                    const modalidadEncontrada = todasLasModalidades.find(m => m.nombre === opcionTitulacion.trim());
                    if (modalidadEncontrada) {
                        idModalidad = modalidadEncontrada.id_modalidad;
                    } else {
                        alert(`La opción de titulación "${opcionTitulacion}" no es válida.`);
                        return;
                    }
                }

                try {
                    const res = await fetch(`/api/expedientes/${idExpediente}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ 
                            id_modalidad: idModalidad, 
                            id_rev_ofic: null,
                            id_rev_jefe: null,
                            id_rev_acad: null,
                            responsable: responsable,
                            comentario: observacion,
                            id_tipo_observacion: idTipoObservacion ? parseInt(idTipoObservacion, 10) : 1
                        }),
                    });

                    if (!res.ok) {
                        const errorData = await res.json();
                        throw new Error(errorData.message || 'Error al actualizar el expediente.');
                    }

                    alert('Cambios guardados correctamente.');
                    location.reload();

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