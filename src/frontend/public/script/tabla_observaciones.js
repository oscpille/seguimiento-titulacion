document.addEventListener('DOMContentLoaded', () => {
    const searchButton = document.getElementById('searchButton');
    const searchAlumnoInput = document.getElementById('searchAlumno');
    const tablaObservacionesBody = document.getElementById('tablaObservacionesBody');

    async function cargarObservacionesNoNotas() {
        try {
            const res = await fetch(`/api/observaciones/no-notas`);
            if (!res.ok) {
                throw new Error(`Error HTTP: ${res.status}`);
            }
            const observaciones = await res.json();
            renderizarTabla(observaciones);
        } catch (error) {
            console.error('Error al cargar observaciones no notas:', error);
            tablaObservacionesBody.innerHTML = `<tr><td colspan="5" class="text-center text-red-500">Error al cargar las observaciones.</td></tr>`;
        }
    }

    async function buscarObservaciones() {
        const idAlumno = searchAlumnoInput.value;
        if (!idAlumno) {
            cargarObservacionesNoNotas();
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
    } else {
        cargarObservacionesNoNotas();
    }

    function renderizarTabla(observaciones) {
        tablaObservacionesBody.innerHTML = '';

        if (observaciones.length === 0) {
            tablaObservacionesBody.innerHTML = `<tr><td colspan="5" class="text-center">No se encontraron observaciones para este alumno.</td></tr>`;
            return;
        }

        observaciones.forEach(obs => {
            const row = document.createElement('tr');
            if (obs.tipo_observacion !== 'Nota' && !obs.atendido) {
                row.classList.add('bg-yellow-200');
            }
            row.innerHTML = `
                <td class="border px-2 py-1">${obs.fecha}</td>
                <td class="border px-2 py-1">${obs.hora}</td>
                <td class="border px-2 py-1">${obs.numero_cuenta}</td>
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
                    row.classList.remove('bg-yellow-200');
                    checkbox.disabled = true;
                } else {
                    row.classList.add('bg-yellow-200');
                }

            } catch (error) {
                console.error('Error al actualizar la observación:', error);
                alert('Error al actualizar la observación.');
                checkbox.checked = !atendido; // Revertir el cambio en caso de error
            }
        }
    });
});
