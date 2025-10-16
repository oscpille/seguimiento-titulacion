console.log("tabla_modalidadUno.js loaded");

const opcionesPorModalidad = new Map();
let todasLasModalidades = [];
let todosLosResponsables = []; // No se usa en esta tabla, pero se obtiene
let todasLasRevisiones = [];

let currentPage = 1;
let entriesPerPage = 10;

document.addEventListener('DOMContentLoaded', () => {
    const tablaModalidadUnoBody = document.getElementById('tablaModalidadUnoBody');
    const entriesPerPageSelect = document.getElementById('entriesPerPage');
    const searchButton = document.getElementById('searchButton');
    const clearButton = document.getElementById('clearButton');
    const searchCuenta = document.getElementById('searchCuenta');
    const searchNombre = document.getElementById('searchNombre');
    const searchPrimerApellido = document.getElementById('searchPrimerApellido');
    const searchSegundoApellido = document.getElementById('searchSegundoApellido');
    const searchCarrera = document.getElementById('searchCarrera');

    const filterInputs = [searchCuenta, searchNombre, searchPrimerApellido, searchSegundoApellido, searchCarrera];

    tablaModalidadUnoBody.addEventListener('click', function(e) {
        if (e.target && e.target.classList.contains('observacion-input')) {
            const row = e.target.closest('tr');
            const idExpediente = row.querySelector('.guardar-cambios-btn').getAttribute('data-id-expediente');
            const idAlumno = row.querySelector('.ver-historial-btn').getAttribute('data-id-alumno');
            window.openObservacionModal({ 
                idExpediente, 
                idAlumno,
                onSave: () => cargarModalidadUno(currentPage, entriesPerPage)
            });
        }
    });

    async function loadCarreras() {
        try {
            const res = await fetch('/api/carreras');
            const carreras = await res.json();
            carreras.forEach(carrera => {
                const option = document.createElement('option');
                option.value = carrera.id;
                option.textContent = `${carrera.id} - ${carrera.nombre}`;
                searchCarrera.appendChild(option);
            });
        } catch (error) {
            console.error('Error al cargar carreras:', error);
        }
    }

    async function cargarModalidadUno(page = 1, limit = entriesPerPage) {
        console.log(`cargarModalidadUno called with page: ${page}, limit: ${limit}`);
        try {
            const params = new URLSearchParams({
                page,
                limit,
                cuenta: searchCuenta.value,
                nombre: searchNombre.value,
                primer_apellido: searchPrimerApellido.value,
                segundo_apellido: searchSegundoApellido.value,
                carrera: searchCarrera.value
            });

            const url = `/api/expedientes/modalidadUno?${params.toString()}`;

            const res = await fetch(url);
            if (!res.ok) {
                throw new Error(`Error HTTP: ${res.status}`);
            }
            const data = await res.json();
            
            todasLasModalidades = data.modalidades;
            todosLosResponsables = data.responsables; // No se usa aquí, pero se recibe
            todasLasRevisiones = data.revisiones;

            opcionesPorModalidad.clear();
            todasLasModalidades.forEach(mod => {
                if (!opcionesPorModalidad.has(mod.nombre)) {
                    opcionesPorModalidad.set(mod.nombre, []);
                }
                opcionesPorModalidad.get(mod.nombre).push({ id: mod.id_modalidad, nombre: mod.tipo });
            });

            renderizarTabla(data.modalidadUno, data.total, page, limit);
        } catch (error) {
            console.error('Error al cargar expedientes de Modalidad Uno:', error);
            tablaModalidadUnoBody.innerHTML = `<tr><td colspan="10" class="text-center text-red-500">Error al cargar los expedientes.</td></tr>`;
        }
    }

    function renderizarTabla(expedientes, total, page, limit) {
        tablaModalidadUnoBody.innerHTML = '';
        const headers = document.getElementById('tablaModalidadUnoHeader');
        headers.innerHTML = `
            <tr>
                <th class="px-2 py-2">Cuenta</th>
                <th class="px-2 py-2">Nombre Completo</th>
                <th class="px-2 py-2">Carrera</th>
                <th class="px-2 py-2">Modalidad</th>
                <th class="px-2 py-2">Opción de Titulación</th>
                <th class="px-2 py-2">Revisión Oficinista</th>
                <th class="px-2 py-2">Revisión Jefe</th>
                <th class="px-2 py-2">Revisión Académica</th>
                <th class="px-2 py-2">Observaciones</th>
                <th class="px-2 py-2">Historial</th>
                <th class="px-2 py-2">Días</th>
                <th class="px-2 py-2">Acción</th>
            </tr>
        `;

        if (!expedientes || expedientes.length === 0) {
            tablaModalidadUnoBody.innerHTML = `<tr><td colspan="12" class="text-center">No hay expedientes en Modalidad Uno.</td></tr>`;
            return;
        }

        const gruposModalidad = [...opcionesPorModalidad.keys()].sort();
        const tipoModalidadOptionsHTML = gruposModalidad.map(grupo => `<option value="${grupo}">${grupo}</option>`).join('');

        const revisionesOptionsHTML = todasLasRevisiones.map(r => `<option value="${r.id_revision}">${r.rev_estatus}</option>`).join('');
        expedientes.forEach(expediente => {
            const row = document.createElement('tr');
            if (expediente.tiene_observacion_pendiente) { // Aplicar el color si hay observaciones pendientes
                row.classList.add('bg-yellow-300');
            }
            row.innerHTML = `
                <td class="border px-2 py-1">${expediente.cuenta}</td>
                <td class="border px-2 py-1">${expediente.nombre_completo}</td>
                <td class="border px-2 py-1">${expediente.carrera}</td>
                <td class="border px-2 py-1"> <!-- Columna Modalidad (grupo) -->
                    <select class="w-full p-1 border rounded tipo-modalidad-select" data-initial-value="${expediente.tipo_modalidad}">
                        <option value="">Seleccionar...</option>
                        ${tipoModalidadOptionsHTML}
                    </select>
                </td>
                <td class="border px-2 py-1"> <!-- Columna Modalidad (nombre específico) -->
                    <select class="w-full p-1 border rounded opcion-titulacion-select" data-initial-value="${expediente.opcion_titulacion}">
                         <option value="">Seleccionar...</option>
                    </select>
                </td>
                <td class="border px-2 py-1">
                    <select class="w-full p-1 border rounded revision-oficinista-select" data-initial-value="${expediente.id_rev_ofic}">
                        <option value="">Pendiente</option>
                        ${revisionesOptionsHTML}
                    </select>
                </td>
                <td class="border px-2 py-1">
                    <select class="w-full p-1 border rounded revision-jefe-select" data-initial-value="${expediente.id_rev_jefe}">
                        <option value="">Pendiente</option>
                        ${revisionesOptionsHTML}
                    </select>
                </td>
                <td class="border px-2 py-1">
                    <select class="w-full p-1 border rounded revision-liberacion-select" data-initial-value="${expediente.id_rev_acad}">
                        <option value="">Pendiente</option>
                        ${revisionesOptionsHTML}
                    </select>
                </td>
                <td class="border px-2 py-1">
                    <textarea class="w-full p-1 border rounded observacion-input" rows="2" placeholder="Añadir observación..." readonly style="cursor: pointer; background-color: #f9f9f9;" data-id-tipo-observacion="1"></textarea>
                </td>
                <td class="border px-2 py-1 text-center">
                    <button class="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded ver-historial-btn" data-id-alumno="${expediente.cuenta}">Historial</button>
                </td>
                <td class="border px-2 py-1 text-center">${expediente.dias_transcurridos} días</td>
                <td class="border px-2 py-1 text-center">
                    <button class="bg-green-500 hover:bg-green-600 text-white px-2 py-1 rounded guardar-cambios-btn" data-id-expediente="${expediente.id_expediente}">Guardar</button>
                </td>
            `;
            tablaModalidadUnoBody.appendChild(row);

            if (expediente.tiene_observacion_pendiente) {
                const revisionSelect = row.querySelector('.revision-liberacion-select');
                const revisarObsOption = todasLasRevisiones.find(r => r.rev_estatus === 'Revisar Observaciones');
                if (revisarObsOption) {
                    revisionSelect.value = revisarObsOption.id_revision;
                }
            }
        });

        document.querySelectorAll('select[data-initial-value]').forEach(select => {
            const initialValue = select.getAttribute('data-initial-value');
            if (initialValue && initialValue !== 'No asignada' && initialValue !== 'Inicio de trámite' && initialValue !== 'No asignado' && initialValue !== 'null' && initialValue !== null) {
                select.value = initialValue;
            } else {
                select.value = ""; // Establecer "Seleccionar..." por defecto
            }
        });

        addEventListenersToRows();
        renderPaginationControls(total, page, limit);
    }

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

            tipoSelect.addEventListener('change', () => actualizarOpcionesModalidad(false));
            actualizarOpcionesModalidad(true); // Llenar al inicio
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
                const idRevision = row.querySelector('.revision-oficinista-select').value;
                const idRevisionJefe = row.querySelector('.revision-jefe-select').value;
                const idRevisionLiberacion = row.querySelector('.revision-liberacion-select').value;
                const observacionTextarea = row.querySelector('.observacion-input');
                const observacion = observacionTextarea.value;
                const idTipoObservacion = observacionTextarea.dataset.idTipoObservacion;

                if (!opcionTitulacion && !idRevision && !idRevisionJefe && !idRevisionLiberacion && !observacion.trim()) {
                    alert('No hay cambios para guardar.');
                    return;
                }

                let idModalidad = null;
                if (opcionTitulacion) {
                    const modalidadEncontrada = todasLasModalidades.find(m => m.tipo === opcionTitulacion);
                    if (modalidadEncontrada) {
                        idModalidad = modalidadEncontrada.id_modalidad;
                    } else {
                        alert(`La modalidad "${opcionTitulacion}" no es válida.`);
                        return;
                    }
                }

                try {
                    const res = await fetch(`/api/expedientes/${idExpediente}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ 
                            id_modalidad: idModalidad, 
                            id_rev_ofic: idRevision ? parseInt(idRevision, 10) : null,
                            id_rev_jefe: idRevisionJefe ? parseInt(idRevisionJefe, 10) : null,
                            id_rev_acad: idRevisionLiberacion ? parseInt(idRevisionLiberacion, 10) : null,
                            responsable: null, // No estamos actualizando el responsable desde aquí
                            comentario: observacion || null,
                            id_tipo_observacion: observacion.trim() ? (idTipoObservacion ? parseInt(idTipoObservacion, 10) : 1) : undefined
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
        const paginationInfo = document.getElementById('paginationInfo');
        if (!paginationControls || !paginationInfo) return;

        const totalPages = Math.ceil(total / limit);
        paginationControls.innerHTML = '';
        paginationInfo.innerHTML = '';

        const buttons = document.createElement('div');
        buttons.className = 'flex';

        paginationInfo.innerText = `Mostrando ${((page - 1) * limit) + 1} a ${Math.min(page * limit, total)} de ${total} entradas`;

        const prevButton = document.createElement('button');
        prevButton.innerText = 'Anterior';
        prevButton.className = 'px-3 py-1 border rounded mr-2';
        prevButton.disabled = page === 1;
        prevButton.addEventListener('click', () => {
            if (currentPage > 1) {
                currentPage--;
                cargarModalidadUno(currentPage, entriesPerPage);
            }
        });
        buttons.appendChild(prevButton);

        for (let i = 1; i <= totalPages; i++) {
            const pageButton = document.createElement('button');
            pageButton.innerText = i;
            pageButton.className = `px-3 py-1 border rounded mr-2 ${i === page ? 'bg-gray-800 text-white' : ''}`;
            pageButton.addEventListener('click', () => {
                currentPage = i;
                cargarModalidadUno(currentPage, entriesPerPage);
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
                cargarModalidadUno(currentPage, entriesPerPage);
            }
        });
        buttons.appendChild(nextButton);

        paginationControls.appendChild(buttons);
    }

    entriesPerPageSelect.addEventListener('change', (e) => {
        entriesPerPage = parseInt(e.target.value, 10);
        currentPage = 1; // Reset to first page
        cargarModalidadUno(currentPage, entriesPerPage);
    });
    
    searchButton.addEventListener('click', () => {
        currentPage = 1;
        cargarModalidadUno(currentPage, entriesPerPage);
    });

    clearButton.addEventListener('click', () => {
        filterInputs.forEach(input => {
            if (input.tagName === 'SELECT') {
                input.value = '';
            } else {
                input.value = '';
            }
        });
        currentPage = 1;
        cargarModalidadUno(currentPage, entriesPerPage);
    });

    filterInputs.forEach(input => {
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                searchButton.click();
            }
        });
    });

    // Para autocompletar desde la URL
    const urlParams = new URLSearchParams(window.location.search);
    const cuentaFromUrl = urlParams.get('cuenta');
    if (cuentaFromUrl) {
        searchCuenta.value = cuentaFromUrl;
    }

    loadCarreras();
    cargarModalidadUno(currentPage, entriesPerPage);
});