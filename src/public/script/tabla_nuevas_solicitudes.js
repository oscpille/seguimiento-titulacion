console.log("tabla_nuevas_solicitudes.js loaded");

document.addEventListener('DOMContentLoaded', () => {
    const tablaSolicitudesBody = document.getElementById('tablaNuevasSolicitudesBody');

    async function cargarNuevasSolicitudes() {
        console.log("cargarNuevasSolicitudes called");
        try {
            const res = await fetch(`/api/expedientes/nuevas_solicitudes`);
            if (!res.ok) {
                throw new Error(`Error HTTP: ${res.status}`);
            }
            const data = await res.json();
            renderizarTabla(data.solicitudes);
        } catch (error) {
            console.error('Error al cargar nuevas solicitudes:', error);
            tablaSolicitudesBody.innerHTML = `<tr><td colspan="9" class="text-center text-red-500">Error al cargar las solicitudes.</td></tr>`;
        }
    }

    function renderizarTabla(solicitudes) {
        tablaSolicitudesBody.innerHTML = '';

        if (!solicitudes || solicitudes.length === 0) {
            tablaSolicitudesBody.innerHTML = `<tr><td colspan="9" class="text-center">No hay nuevas solicitudes.</td></tr>`;
            return;
        }

        solicitudes.forEach(solicitud => {
            const fecha = new Date(solicitud.fecha_hora).toLocaleDateString('es-ES', {
                year: 'numeric',
                month: 'long',
                day: '2-digit'
            });
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="border px-2 py-1">${solicitud.cuenta}</td>
                <td class="border px-2 py-1">${solicitud.nombre_completo}</td>
                <td class="border px-2 py-1">${solicitud.carrera}</td>
                <td class="border px-2 py-1">${solicitud.modalidad}</td>
                <td class="border px-2 py-1">${solicitud.opcion_titulacion}</td>
                <td class="border px-2 py-1">${solicitud.responsable}</td>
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

        // Añadir event listeners a los nuevos botones
        document.querySelectorAll('.ver-observaciones-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const idAlumno = e.target.getAttribute('data-id-alumno');
                // Redirigir a la página de observaciones con la cuenta del alumno como parámetro
                window.location.href = `/observaciones?id_alumno=${idAlumno}`;
            });
        });

        // Añadir event listeners a los botones de guardar
        document.querySelectorAll('.guardar-cambios-btn').forEach(button => {
            button.addEventListener('click', async (e) => {
                const idExpediente = e.target.getAttribute('data-id-expediente');
                const row = e.target.closest('tr');
                const observacion = row.querySelector('.observacion-input').value;

                if (!observacion.trim()) {
                    alert('Por favor, ingrese una observación antes de guardar.');
                    return;
                }

                try {
                    const res = await fetch(`/api/expedientes/${idExpediente}/observacion`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({ comentario: observacion }),
                    });

                    if (!res.ok) {
                        throw new Error('Error al guardar la observación.');
                    }

                    alert('Observación guardada correctamente.');
                    location.reload(); // Recargar la página para ver los cambios
                } catch (error) {
                    console.error('Error:', error);
                    alert('No se pudo guardar la observación.');
                }
            });
        });
    }

    cargarNuevasSolicitudes();
});