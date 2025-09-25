document.addEventListener('DOMContentLoaded', () => {
    const tablaHistorialBody = document.getElementById('tablaHistorialBody');
    const searchButton = document.getElementById('searchButton');
    const searchAlumnoInput = document.getElementById('searchAlumno');

    async function cargarHistorial(idAlumno = '') {
        try {
            let url = `/api/historial`;
            if (idAlumno) {
                url += `?id_alumno=${idAlumno}`;
            }
            const res = await fetch(url);
            if (!res.ok) {
                // Si no se encuentra el alumno, mostrar tabla vacía en lugar de error.
                if (res.status === 404 && idAlumno) {
                    renderizarTabla([]);
                    return;
                }
                throw new Error(`Error HTTP: ${res.status}`);
            }
            const historial = await res.json();
            renderizarTabla(historial);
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
            row.innerHTML = `
                <td class="border px-2 py-1">${item.fecha_y_hora}</td>
                <td class="border px-2 py-1">${item.id_del_alumno}</td>
                <td class="border px-2 py-1">${item.nombre_del_alumno}</td>
                <td class="border px-2 py-1">${item.comentario || ''}</td>
                <td class="border px-2 py-1">${item.usuario_que_realizo_la_accion}</td>
                <td class="border px-2 py-1">${item.estatus}</td>
            `;
            tablaHistorialBody.appendChild(row);
        });
    }

    searchButton.addEventListener('click', () => {
        const idAlumno = searchAlumnoInput.value.trim();
        cargarHistorial(idAlumno);
    });

    searchAlumnoInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            searchButton.click();
        }
    });

    // Para autocompletar desde la URL al cargar la página
    const urlParams = new URLSearchParams(window.location.search);
    const idAlumnoFromUrl = urlParams.get('id_alumno');
    if (idAlumnoFromUrl) {
        searchAlumnoInput.value = idAlumnoFromUrl;
        cargarHistorial(idAlumnoFromUrl);
    } else {
        cargarHistorial();
    }
});
