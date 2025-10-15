document.addEventListener('DOMContentLoaded', () => {
    const tablaHistorialBody = document.getElementById('tablaHistorialBody');
    const searchButton = document.getElementById('searchButton');
    const searchAlumnoInput = document.getElementById('searchAlumno');
    const entriesPerPageSelect = document.getElementById('entriesPerPage');
    const paginationControls = document.getElementById('paginationControls');
    const backButton = document.getElementById('backButton');

    let currentPage = 1;
    let entriesPerPage = 10;

    async function cargarHistorial(idAlumno = '', page = 1, limit = 10) {
        try {
            let url = `/api/historial?page=${page}&limit=${limit}`;
            if (idAlumno) {
                url += `&id_alumno=${idAlumno}`;
            }
            const res = await fetch(url);
            if (!res.ok) {
                if (res.status === 404 && idAlumno) {
                    renderizarTabla([]);
                    renderPaginationControls(0, page, limit);
                    return;
                }
                throw new Error(`Error HTTP: ${res.status}`);
            }
            const data = await res.json();
            renderizarTabla(data.historial);
            renderPaginationControls(data.total, page, limit);
        } catch (error) {
            console.error('Error al cargar el historial:', error);
            tablaHistorialBody.innerHTML = `<tr><td colspan="10" class="text-center text-red-500">Error al cargar el historial.</td></tr>`;
        }
    }

    function renderizarTabla(historial) {
        tablaHistorialBody.innerHTML = '';

        if (historial.length === 0) {
            tablaHistorialBody.innerHTML = `<tr><td colspan="6" class="text-center">No se encontraron movimientos en el historial.</td></tr>`;
            return;
        }

        historial.forEach(item => {
            const row = document.createElement('tr');
            if (item.tiene_observacion_pendiente) {
                row.classList.add('bg-yellow-300');
            }
            row.innerHTML = `
                <td class="border px-2 py-1">${item.fecha_y_hora}</td>
                <td class="border px-2 py-1"><a href="/historial?id_alumno=${item.id_del_alumno}" class="text-blue-500 hover:underline">${item.id_del_alumno}</a></td>
                <td class="border px-2 py-1">${item.nombre_del_alumno}</td>
                <td class="border px-2 py-1">${item.comentario || ''}</td>
                <td class="border px-2 py-1">${item.usuario_que_realizo_la_accion}</td>
                <td class="border px-2 py-1">${item.estatus}</td>
            `;
            tablaHistorialBody.appendChild(row);
        });
    }

    function renderPaginationControls(total, page, limit) {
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
                const idAlumno = searchAlumnoInput.value.trim();
                cargarHistorial(idAlumno, currentPage, entriesPerPage); 
            } 
        });
        buttons.appendChild(prevButton);

        for (let i = 1; i <= totalPages; i++) {
            const pageButton = document.createElement('button');
            pageButton.innerText = i;
            pageButton.className = `px-3 py-1 border rounded mr-2 ${i === page ? 'bg-gray-800 text-white' : ''}`;
            pageButton.addEventListener('click', () => { 
                currentPage = i; 
                const idAlumno = searchAlumnoInput.value.trim();
                cargarHistorial(idAlumno, currentPage, entriesPerPage); 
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
                const idAlumno = searchAlumnoInput.value.trim();
                cargarHistorial(idAlumno, currentPage, entriesPerPage); 
            } 
        });
        buttons.appendChild(nextButton);

        paginationControls.appendChild(buttons);
    }

    searchButton.addEventListener('click', () => {
        const idAlumno = searchAlumnoInput.value.trim();
        currentPage = 1;
        cargarHistorial(idAlumno, currentPage, entriesPerPage);
    });

    backButton.addEventListener('click', () => {
        window.history.back();
    });

    searchAlumnoInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            searchButton.click();
        }
    });

    entriesPerPageSelect.addEventListener('change', (e) => {
        entriesPerPage = parseInt(e.target.value, 10);
        currentPage = 1;
        const idAlumno = searchAlumnoInput.value.trim();
        cargarHistorial(idAlumno, currentPage, entriesPerPage);
    });

    const urlParams = new URLSearchParams(window.location.search);
    const idAlumnoFromUrl = urlParams.get('id_alumno');
    const cuentaFromUrl = urlParams.get('cuenta');
    if (idAlumnoFromUrl || cuentaFromUrl) {
        searchCuenta.value = idAlumnoFromUrl || cuentaFromUrl;
    }

    loadUsers();
    cargarHistorial(currentPage, entriesPerPage);
});