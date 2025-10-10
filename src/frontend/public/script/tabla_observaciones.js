document.addEventListener('DOMContentLoaded', () => {
    const searchButton = document.getElementById('searchButton');
    const backButton = document.getElementById('backButton');
    const searchAlumnoInput = document.getElementById('searchAlumno');
    const tablaObservacionesBody = document.getElementById('tablaObservacionesBody');
    const entriesPerPageSelect = document.getElementById('entriesPerPage');
    const paginationControls = document.getElementById('paginationControls');

    let currentPage = 1;
    let entriesPerPage = 10;
    let currentApiEndpoint = '/api/observaciones/no-notas';

    async function loadData(page = 1) {
        currentPage = page;
        const limit = entriesPerPage;
        const url = `${currentApiEndpoint}?page=${currentPage}&limit=${limit}`;

        try {
            const res = await fetch(url);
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

    function buscarObservaciones() {
        const idAlumno = searchAlumnoInput.value;
        if (!idAlumno) {
            currentApiEndpoint = '/api/observaciones/no-notas';
        } else {
            currentApiEndpoint = `/api/observaciones/${idAlumno}`;
        }
        loadData(1);
    }

    searchButton.addEventListener('click', buscarObservaciones);
    backButton.addEventListener('click', () => {
        window.history.back();
    });

    tablaObservacionesBody.addEventListener('click', (e) => {
        if (e.target.classList.contains('numero-cuenta-link')) {
            e.preventDefault();
            const idAlumno = e.target.dataset.idAlumno;
            searchAlumnoInput.value = idAlumno;
            buscarObservaciones();
        }
    });

    entriesPerPageSelect.addEventListener('change', (e) => {
        entriesPerPage = parseInt(e.target.value, 10);
        loadData(1);
    });

    // Para autocompletar desde la URL
    const urlParams = new URLSearchParams(window.location.search);
    const idAlumnoFromUrl = urlParams.get('id_alumno');
    if (idAlumnoFromUrl) {
        searchAlumnoInput.value = idAlumnoFromUrl;
        buscarObservaciones();
    } else {
        loadData(1);
    }

    function renderPaginationControls(total) {
        if (!paginationControls) return;

        const totalPages = Math.ceil(total / entriesPerPage);
        paginationControls.innerHTML = '';

        const info = document.createElement('div');
        info.innerText = `Mostrando ${((currentPage - 1) * entriesPerPage) + 1} a ${Math.min(currentPage * entriesPerPage, total)} de ${total} entradas`;
        paginationControls.appendChild(info);

        const buttons = document.createElement('div');
        buttons.className = 'flex';

        const prevButton = document.createElement('button');
        prevButton.innerText = 'Anterior';
        prevButton.className = 'px-3 py-1 border rounded mr-2';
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
            pageButton.className = `px-3 py-1 border rounded mr-2 ${i === currentPage ? 'bg-gray-800 text-white' : ''}`;
            pageButton.addEventListener('click', () => { 
                loadData(i);
            });
            buttons.appendChild(pageButton);
        }

        const nextButton = document.createElement('button');
        nextButton.innerText = 'Siguiente';
        nextButton.className = 'px-3 py-1 border rounded';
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
                <td class="border px-2 py-1">${obs.detalle}</td>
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
});
