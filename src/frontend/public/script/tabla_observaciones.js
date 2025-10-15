document.addEventListener('DOMContentLoaded', () => {
    const searchButton = document.getElementById('searchButton');
    const clearButton = document.getElementById('clearButton');
    const backButton = document.getElementById('backButton');
    const searchCuenta = document.getElementById('searchCuenta');
    const searchNombre = document.getElementById('searchNombre');
    const searchPrimerApellido = document.getElementById('searchPrimerApellido');
    const searchSegundoApellido = document.getElementById('searchSegundoApellido');
    const searchTipoObservacion = document.getElementById('searchTipoObservacion');
    const tablaObservacionesBody = document.getElementById('tablaObservacionesBody');
    const entriesPerPageSelect = document.getElementById('entriesPerPage');

    let currentPage = 1;
    let entriesPerPage = parseInt(entriesPerPageSelect.value, 10);
    const filterInputs = [searchCuenta, searchNombre, searchPrimerApellido, searchSegundoApellido, searchTipoObservacion];

    async function loadTiposObservacion() {
        try {
            const res = await fetch('/api/tipos-observacion');
            const tipos = await res.json();
            tipos.forEach(tipo => {
                const option = document.createElement('option');
                option.value = tipo.id_tipo_observacion;
                option.textContent = tipo.tipo_observacion;
                searchTipoObservacion.appendChild(option);
            });
        } catch (error) {
            console.error('Error al cargar tipos de observación:', error);
        }
    }

    async function loadData(page = 1) {
        currentPage = page;
        const limit = entriesPerPage;
        const params = new URLSearchParams({
            page: currentPage,
            limit,
            cuenta: searchCuenta.value,
            nombre: searchNombre.value,
            primer_apellido: searchPrimerApellido.value,
            segundo_apellido: searchSegundoApellido.value,
            tipo_observacion: searchTipoObservacion.value
        });

        try {
            const res = await fetch(`/api/observaciones/all?${params.toString()}`);
            if (!res.ok) {
                throw new Error(`Error HTTP: ${res.status}`);
            }
            const data = await res.json();
            renderizarTabla(data.observaciones);
            renderPaginationControls(data.total);
        } catch (error) {
            console.error('Error al cargar observaciones:', error);
            tablaObservacionesBody.innerHTML = `<tr><td colspan="8" class="text-center text-red-500">Error al cargar las observaciones.</td></tr>`;
        }
    }

    searchButton.addEventListener('click', () => loadData(1));
    backButton.addEventListener('click', () => {
        window.history.back();
    });

    tablaObservacionesBody.addEventListener('click', (e) => {
        if (e.target.classList.contains('numero-cuenta-link')) {
            e.preventDefault();
            const idAlumno = e.target.dataset.idAlumno;
            searchCuenta.value = idAlumno;
            filterInputs.filter(input => input.id !== 'searchCuenta').forEach(input => input.value = '');
            loadData(1);
        }
    });

    entriesPerPageSelect.addEventListener('change', (e) => {
        entriesPerPage = parseInt(e.target.value, 10);
        loadData(1);
    });

    clearButton.addEventListener('click', () => {
        filterInputs.forEach(input => input.value = '');
        loadData(1);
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
    const idAlumnoFromUrl = urlParams.get('id_alumno');
    if (idAlumnoFromUrl) {
        searchCuenta.value = idAlumnoFromUrl;
        loadData(1);
    } else {
        loadData(1);
    }

    function renderPaginationControls(total) {
        const paginationControls = document.getElementById('paginationControls');
        const paginationInfo = document.getElementById('paginationInfo');
        if (!paginationControls || !paginationInfo) return;

        if (!paginationControls) return;

        const totalPages = Math.ceil(total / entriesPerPage);
        paginationControls.innerHTML = '';
        paginationInfo.innerHTML = '';

        const buttons = document.createElement('div');
        buttons.className = 'flex';

        paginationInfo.innerText = `Mostrando ${((currentPage - 1) * entriesPerPage) + 1} a ${Math.min(currentPage * entriesPerPage, total)} de ${total} entradas`;

        const prevButton = document.createElement('button');
        prevButton.innerText = 'Anterior';
        prevButton.className = 'px-3 py-1 border rounded mr-2 disabled:opacity-50';
        prevButton.disabled = currentPage === 1;
        prevButton.addEventListener('click', () => { 
            if (currentPage > 1) { 
                loadData(currentPage - 1);
            } 
        });
        buttons.appendChild(prevButton);

        for (let i = 1; i <= totalPages; i++) {
            const pageButton = document.createElement('button');
            pageButton.innerText = i;
            pageButton.className = `px-3 py-1 border rounded mr-2 ${i === currentPage ? 'bg-gray-800 text-white' : 'hover:bg-gray-200'}`;
            pageButton.addEventListener('click', () => { 
                loadData(i);
            });
            buttons.appendChild(pageButton);
        }

        const nextButton = document.createElement('button');
        nextButton.innerText = 'Siguiente';
        nextButton.className = 'px-3 py-1 border rounded disabled:opacity-50';
        nextButton.disabled = currentPage === totalPages;
        nextButton.addEventListener('click', () => { 
            if (currentPage < totalPages) { 
                loadData(currentPage + 1);
            } 
        });
        buttons.appendChild(nextButton);

        paginationControls.appendChild(buttons);
    }

    function renderizarTabla(observaciones) {
        tablaObservacionesBody.innerHTML = '';

        if (observaciones.length === 0) {
            tablaObservacionesBody.innerHTML = `<tr><td colspan="8" class="text-center">No se encontraron observaciones para este alumno.</td></tr>`;
            return;
        }

        observaciones.forEach(obs => {
            const row = document.createElement('tr');
            if (obs.tipo_observacion !== 'Nota' && !obs.atendido) {
                row.classList.add('bg-yellow-300');
            }
            row.innerHTML = `
                <td class="border px-2 py-1">${obs.fecha}</td>
                <td class="border px-2 py-1">${obs.hora}</td>
                <td class="border px-2 py-1"><a href="#" class="text-blue-500 hover:underline numero-cuenta-link" data-id-alumno="${obs.numero_cuenta}">${obs.numero_cuenta}</a></td>
                <td class="border px-2 py-1">${obs.nombre_completo}</td>
                <td class="border px-2 py-1">${obs.usuario_asignado}</td>
                <td class="border px-2 py-1">${obs.tipo_observacion}</td>
                <td class="border px-2 py-1 font-bold italic">${obs.detalle}</td>
                <td class="border px-2 py-1 text-center">
                    <input type="checkbox" class="atendido-checkbox" data-id-observacion="${obs.id_observacion}" ${obs.atendido ? 'checked disabled' : ''}>
                </td>
            `;
            tablaObservacionesBody.appendChild(row);
        });
    }

    tablaObservacionesBody.addEventListener('change', async (e) => {
        if (e.target.classList.contains('atendido-checkbox')) {
            const checkbox = e.target;
            const idObservacion = checkbox.dataset.idObservacion;
            const atendido = checkbox.checked;

            try {
                const res = await fetch(`/api/observaciones/${idObservacion}`,
                    {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ atendido })
                    });

                if (!res.ok) {
                    throw new Error(`Error HTTP: ${res.status}`);
                }

                const row = checkbox.closest('tr');
                if (atendido) {
                    row.classList.remove('bg-yellow-300');
                    checkbox.disabled = true;
                } else {
                    row.classList.add('bg-yellow-300');
                }

            } catch (error) {
                console.error('Error al actualizar la observación:', error);
                alert('Error al actualizar la observación.');
                checkbox.checked = !atendido; // Revertir el cambio en caso de error
            }
        }
    });

    loadTiposObservacion();
});
