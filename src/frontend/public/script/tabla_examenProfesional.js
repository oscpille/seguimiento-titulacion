console.log("tabla_examenProfesional.js loaded");

const opcionesPorModalidad = new Map();
let todasLasModalidades = [];
let todosLosResponsables = [];
let todasLasRevisiones = [];

let currentPage = 1;
let entriesPerPage = 10;

document.addEventListener('DOMContentLoaded', () => {
    const tablaBody = document.getElementById('tablaExamenProfesionalBody');
    const entriesPerPageSelect = document.getElementById('entriesPerPage');
    const searchButton = document.getElementById('searchButton');
    const clearButton = document.getElementById('clearButton');
    const searchCuenta = document.getElementById('searchCuenta');
    const searchNombre = document.getElementById('searchNombre');
    const searchPrimerApellido = document.getElementById('searchPrimerApellido');
    const searchSegundoApellido = document.getElementById('searchSegundoApellido');
    const searchCarrera = document.getElementById('searchCarrera');

    const filterInputs = [searchCuenta, searchNombre, searchPrimerApellido, searchSegundoApellido, searchCarrera];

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

    async function cargarDatos(page = 1, limit = entriesPerPage) {
        console.log(`cargarDatos called with page: ${page}, limit: ${limit}`);
        try {
            const params = new URLSearchParams({
                page, limit,
                cuenta: searchCuenta.value,
                nombre: searchNombre.value,
                primer_apellido: searchPrimerApellido.value,
                segundo_apellido: searchSegundoApellido.value,
                carrera: searchCarrera.value
            });
            let url = `/api/expedientes/examen-profesional?${params.toString()}`;
            const res = await fetch(url);
            if (!res.ok) {
                throw new Error(`Error HTTP: ${res.status}`);
            }
            const data = await res.json();
            
            todasLasModalidades = data.modalidades;
            todosLosResponsables = data.responsables;
            todasLasRevisiones = data.revisiones;

            opcionesPorModalidad.clear();
            data.modalidades.forEach(mod => {
                if (!opcionesPorModalidad.has(mod.nombre)) {
                    opcionesPorModalidad.set(mod.nombre, []);
                }
                opcionesPorModalidad.get(mod.nombre).push({ id: mod.id_modalidad, nombre: mod.tipo });
            });

            renderizarTabla(data.expedientes, data.total, page, limit);
        } catch (error) {
            console.error('Error al cargar expedientes de Examen Profesional:', error);
            tablaBody.innerHTML = `<tr><td colspan="10" class="text-center text-red-500">Error al cargar los expedientes.</td></tr>`;
        }
    }

    function renderizarTabla(expedientes, total, page, limit) {
        tablaBody.innerHTML = '';
        const headers = document.getElementById('tablaExamenProfesionalHeader');
        if (headers) { // Check if header element exists
            headers.innerHTML = `
                <tr>
                    <th class="px-2 py-2">Cuenta</th>
                    <th class="px-2 py-2">Nombre Completo</th>
                    <th class="px-2 py-2">Carrera</th>
                    <th class="px-2 py-2">Modalidad</th>
                    <th class="px-2 py-2">Opción de Titulación</th>
                    <th class="px-2 py-2">Fecha de Exámen</th>
                    <th class="px-2 py-2">Aprobado</th>
                    <th class="px-2 py-2">Reagendación</th>
                    <th class="px-2 py-2">Observaciones</th>
                    <th class="px-2 py-2">Historial</th>
                    <th class="px-2 py-2">Días</th>
                    <th class="px-2 py-2">Acción</th>
                </tr>
            `;
        }

        if (!expedientes || expedientes.length === 0) {
            tablaBody.innerHTML = `<tr><td colspan="10" class="text-center">No hay expedientes en esta etapa.</td></tr>`;
            return;
        }

        const gruposModalidad = [...opcionesPorModalidad.keys()].filter(Boolean).sort(); // Filtrar nulos/undefined y ordenar
        const tipoModalidadOptionsHTML = gruposModalidad.map(grupo => `<option value="${grupo}">${grupo}</option>`).join('');

        expedientes.forEach(expediente => {
            const row = document.createElement('tr');

            row.innerHTML = `
                <td class="border px-2 py-1">${expediente.cuenta}</td>
                <td class="border px-2 py-1">${expediente.nombre_completo}</td>
                <td class="border px-2 py-1">${expediente.carrera}</td>
                <td class="border px-2 py-1">
                    <select class="w-full p-1 border rounded tipo-modalidad-select" data-initial-value="${expediente.tipo_modalidad}">
                        <option value="">Seleccionar...</option>
                        ${tipoModalidadOptionsHTML}
                    </select>
                </td>
                <td class="border px-2 py-1">
                    <select class="w-full p-1 border rounded opcion-titulacion-select" data-initial-value="${expediente.opcion_titulacion}">
                         <option value="">Seleccionar...</option>
                         <!-- Opciones se llenan dinámicamente -->
                    </select>
                </td>
                 <td class="border px-2 py-1">
                    <input type="date" class="w-full p-1 border rounded fecha-examen-input" value="${expediente.fecha_examen || ''}">
                </td>
                <td class="border px-2 py-1 text-center">
                    <label class="flex justify-center items-center h-full w-full p-2 cursor-pointer">
                        <input type="checkbox" class="h-5 w-5 aprobado-checkbox" data-initial-checked="${expediente.aprobacion}" ${expediente.aprobacion ? 'checked' : ''}>
                    </label>
                </td>
                <td class="border px-2 py-1">
                    <button class="bg-yellow-500 hover:bg-yellow-600 text-white px-2 py-1 rounded reagendar-btn" data-id-expediente="${expediente.id_expediente}" data-id-alumno="${expediente.cuenta}">Reagendar</button>
                </td>
                <td class="border px-2 py-1" style="min-width: 200px;">
                    <input type="text" class="w-full p-1 border rounded observacion-input" placeholder="Añadir observación..." readonly style="cursor: pointer; background-color: #f9f9f9;">
                </td>
                <td class="border px-2 py-1 text-center">
                    <button class="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded ver-historial-btn" data-id-alumno="${expediente.cuenta}">Historial</button>
                </td>
                <td class="border px-2 py-1 text-center">${expediente.dias_transcurridos} días</td>
                <td class="border px-2 py-1 text-center">
                    <button class="bg-green-500 hover:bg-green-600 text-white px-2 py-1 rounded guardar-cambios-btn" data-id-expediente="${expediente.id_expediente}">Guardar</button>
                </td>
            `;
            tablaBody.appendChild(row);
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

    document.getElementById('tablaExamenProfesionalBody').addEventListener('click', function(e) {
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

            // Actualizar al cambiar y al cargar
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
                const fechaExamen = row.querySelector('.fecha-examen-input').value;
                const aprobadoCheckbox = row.querySelector('.aprobado-checkbox');
                const aprobado = aprobadoCheckbox.checked;
                const aprobadoInicial = aprobadoCheckbox.getAttribute('data-initial-checked') === 'true';
                const observacion = row.querySelector('.observacion-input').value;
                const idTipoObservacion = row.querySelector('.observacion-input').getAttribute('data-id-tipo');

                // Validar que al menos un campo tenga datos para guardar
                // Se comprueba si el valor de 'aprobado' ha cambiado respecto a su valor inicial
                if (!opcionTitulacion && !fechaExamen && (aprobado === aprobadoInicial) && !observacion.trim()) {
                    alert('No hay cambios para guardar.');
                    return;
                }

                let idModalidad = null;
                if (opcionTitulacion) {
                    // Buscar la modalidad por su nombre (la opción específica) para obtener el ID correcto
                    const modalidadEncontrada = todasLasModalidades.find(m => m.tipo === opcionTitulacion.trim());
                    if (modalidadEncontrada) idModalidad = modalidadEncontrada.id_modalidad;
                    else {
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
                            fecha_examen: fechaExamen || null,
                            aprobacion: aprobado,
                            comentario: observacion,
                            id_tipo_observacion: idTipoObservacion ? parseInt(idTipoObservacion, 10) : null
                        }),
                    });
                    if (!res.ok) throw new Error((await res.json()).message || 'Error al actualizar.');
                    
                    alert('Cambios guardados correctamente.');
                    location.reload();
                } catch (error) {
                    console.error('Error:', error);
                    alert(`Error al guardar: ${error.message}`);
                }
            });
        });

        document.querySelectorAll('.reagendar-btn').forEach(button => {
            button.addEventListener('click', async (e) => {
                const idExpediente = e.target.getAttribute('data-id-expediente');
                const idAlumno = e.target.getAttribute('data-id-alumno');
                const row = e.target.closest('tr');
                const fechaExamen = row.querySelector('.fecha-examen-input').value;

                if (!confirm(`¿Estás seguro de que deseas reagendar el examen para el alumno ${idAlumno}? Esto limpiará la fecha de examen actual y preparará una nueva entrada.`)) {
                    return;
                }

                try {
                    const res = await fetch(`/api/expedientes/reagendar-examen`, { // Note: This is the correct endpoint for this action
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id_expediente: idExpediente, id_alumno: idAlumno, fecha_examen: fechaExamen || null }),
                    });
                    if (!res.ok) throw new Error((await res.json()).message || 'Error al reagendar.');
                    
                    alert('Examen preparado para reagendación. La página se recargará.');
                    location.reload();
                } catch (error) {
                    console.error('Error:', error);
                    alert(`Error al reagendar: ${error.message}`);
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
        prevButton.className = 'px-3 py-1 border rounded mr-2 disabled:opacity-50';
        prevButton.disabled = page === 1;
        prevButton.addEventListener('click', () => {
            if (currentPage > 1) {
                currentPage--;
                cargarDatos(currentPage, entriesPerPage);
            }
        });
        buttons.appendChild(prevButton);

        for (let i = 1; i <= totalPages; i++) {
            const pageButton = document.createElement('button');
            pageButton.innerText = i;
            pageButton.className = `px-3 py-1 border rounded mr-2 ${i === page ? 'bg-gray-800 text-white' : 'hover:bg-gray-200'}`;
            pageButton.addEventListener('click', () => {
                currentPage = i;
                cargarDatos(currentPage, entriesPerPage);
            });
            buttons.appendChild(pageButton);
        }

        const nextButton = document.createElement('button');
        nextButton.innerText = 'Siguiente';
        nextButton.className = 'px-3 py-1 border rounded disabled:opacity-50';
        nextButton.disabled = page === totalPages;
        nextButton.addEventListener('click', () => {
            if (currentPage < totalPages) {
                currentPage++;
                cargarDatos(currentPage, entriesPerPage);
            }
        });
        buttons.appendChild(nextButton);

        paginationControls.appendChild(buttons);
    }

    entriesPerPageSelect.addEventListener('change', (e) => {
        entriesPerPage = parseInt(e.target.value, 10);
        currentPage = 1;
        cargarDatos(currentPage, entriesPerPage);
    });

    searchButton.addEventListener('click', () => {
        currentPage = 1;
        cargarDatos(currentPage, entriesPerPage);
    });

    clearButton.addEventListener('click', () => {
        filterInputs.forEach(input => input.value = '');
        currentPage = 1;
        cargarDatos(currentPage, entriesPerPage);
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
    cargarDatos(currentPage, entriesPerPage);
});