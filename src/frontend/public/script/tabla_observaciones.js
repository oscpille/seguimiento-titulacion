document.addEventListener('DOMContentLoaded', () => {
    const searchButton = document.getElementById('searchButton');
    const searchAlumnoInput = document.getElementById('searchAlumno');
    const tablaObservacionesBody = document.getElementById('tablaObservacionesBody');

    async function buscarObservaciones() {
        const idAlumno = searchAlumnoInput.value;
        if (!idAlumno) {
            alert('Por favor, ingrese un número de cuenta.');
            return;
        }
        try {
            const res = await fetch(`/api/observaciones/${idAlumno}`);
            if (!res.ok) {
                throw new Error(`Error HTTP: ${res.status}`);
            }
            const observaciones = await res.json();
            renderizarTabla(observaciones);
        } catch (error) {
            console.error('Error al cargar observaciones:', error);
            tablaObservacionesBody.innerHTML = `<tr><td colspan="5" class="text-center text-red-500">Error al cargar las observaciones.</td></tr>`;
        }
    }

    searchButton.addEventListener('click', buscarObservaciones);

    // Para autocompletar desde la URL
    const urlParams = new URLSearchParams(window.location.search);
    const idAlumnoFromUrl = urlParams.get('id_alumno');
    if (idAlumnoFromUrl) {
        searchAlumnoInput.value = idAlumnoFromUrl;
        buscarObservaciones();
    }

    function renderizarTabla(observaciones) {
        tablaObservacionesBody.innerHTML = '';

        if (observaciones.length === 0) {
            tablaObservacionesBody.innerHTML = `<tr><td colspan="5" class="text-center">No se encontraron observaciones para este alumno.</td></tr>`;
            return;
        }

        observaciones.forEach(obs => {
            const row = document.createElement('tr');
            if (obs.tipo_observacion !== 'General') {
                row.classList.add('bg-yellow-200');
            }
            row.innerHTML = `
                <td class="border px-2 py-1">${obs.fecha}</td>
                <td class="border px-2 py-1">${obs.hora}</td>
                <td class="border px-2 py-1">${obs.tipo_observacion}</td>
                <td class="border px-2 py-1">${obs.detalle}</td>
                <td class="border px-2 py-1">${obs.atendido ? 'Sí' : 'No'}</td>
            `;
            tablaObservacionesBody.appendChild(row);
        });
    }
});
