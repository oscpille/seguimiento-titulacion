console.log("tabla_nuevas_solicitudes.js loaded");

document.addEventListener('DOMContentLoaded', () => {
    const tablaSolicitudesBody = document.getElementById('tablaNuevasSolicitudesBody');
    let oficinistas = [];
    let modalidades = [];

    // Function to save changes for a specific row
    async function guardarCambios(idExpediente, row) {
        const observacion = row.querySelector('.observacion-input').value;
        const idModalidad = row.querySelector('.modalidad-select').value;
        const responsable = row.querySelector('.responsable-select').value;
        const estatus = row.querySelector('.opcion-titulacion-select').value;

        try {
            // 1. Update expediente (modalidad, responsable, estatus)
            const updatePayload = {
                id_modalidad: idModalidad ? parseInt(idModalidad, 10) : null,
                responsable: responsable || null,
                estatus: estatus || null
            };

            const updateRes = await fetch(`/api/expedientes/${idExpediente}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatePayload),
            });

            if (!updateRes.ok) {
                throw new Error('Error al actualizar el expediente.');
            }

            // 2. Save observation if it exists
            if (observacion.trim()) {
                const obsRes = await fetch(`/api/expedientes/${idExpediente}/observacion`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ comentario: observacion }),
                });

                if (!obsRes.ok) {
                    throw new Error('Error al guardar la observación.');
                }
            }

            alert('Cambios guardados correctamente.');
            location.reload();
        } catch (error) {
            console.error('Error:', error);
            alert('No se pudieron guardar todos los cambios.');
        }
    }

    async function fetchData() {
        try {
            const [solicitudesRes, oficinistasRes, modalidadesRes] = await Promise.all([
                fetch(`/api/expedientes/nuevas_solicitudes`),
                fetch(`/api/usuarios/oficinistas`),
                fetch(`/api/modalidades`)
            ]);

            if (!solicitudesRes.ok) throw new Error(`Error HTTP: ${solicitudesRes.status}`);
            if (!oficinistasRes.ok) throw new Error(`Error HTTP: ${oficinistasRes.status}`);
            if (!modalidadesRes.ok) throw new Error(`Error HTTP: ${modalidadesRes.status}`);

            const data = await solicitudesRes.json();
            oficinistas = await oficinistasRes.json();
            modalidades = await modalidadesRes.json();
            
            renderizarTabla(data.solicitudes);
        } catch (error) {
            console.error('Error al cargar datos:', error);
            tablaSolicitudesBody.innerHTML = `<tr><td colspan="10" class="text-center text-red-500">Error al cargar los datos.</td></tr>`;
        }
    }

    function renderizarTabla(solicitudes) {
        tablaSolicitudesBody.innerHTML = '';

        if (!solicitudes || solicitudes.length === 0) {
            tablaSolicitudesBody.innerHTML = `<tr><td colspan="10" class="text-center">No hay nuevas solicitudes.</td></tr>`;
            return;
        }

        const desiredModalities = [
            'Trabajo Escrito y Réplica Oral',
            'Trabajo Escrito sin Replica Oral',
            'Sin Trabajo Escrito ni Réplica Oral'
        ];

        const modalityMap = new Map([
            ['Trabajo Escrito y Réplica Oral', 'Mod1'],
            ['Trabajo Escrito sin Replica Oral', 'Mod2'],
            ['Sin Trabajo Escrito ni Réplica Oral', 'Mod3']
        ]);

        solicitudes.forEach(solicitud => {
            const row = document.createElement('tr');
            row.dataset.idExpediente = solicitud.id_expediente; // Store id for event delegation

            const oficinistasOptions = oficinistas.map(o => {
                const fullName = `${o.nombre} ${o.apellido_paterno || ''}`.trim();
                return `<option value="${fullName}" ${solicitud.responsable === fullName ? 'selected' : ''}>${fullName}</option>`;
            }).join('');

            const filteredModalidades = modalidades.modalidades
                .filter(m => desiredModalities.includes(m.nombre))
                .sort((a, b) => desiredModalities.indexOf(a.nombre) - desiredModalities.indexOf(b.nombre));

            const modalidadesOptions = filteredModalidades.map(m => {
                const prefix = modalityMap.get(m.nombre) || '';
                const displayName = `${prefix}: ${m.nombre}`;
                const isSelected = solicitud.modalidad === m.nombre;
                return `<option value="${m.id_modalidad}" ${isSelected ? 'selected' : ''}>${displayName}</option>`;
            }).join('');

            row.innerHTML = `
                <td class="border px-2 py-1">${solicitud.cuenta}</td>
                <td class="border px-2 py-1">${solicitud.nombre_completo}</td>
                <td class="border px-2 py-1">${solicitud.carrera}</td>
                <td class="border px-2 py-1">
                    <select class="w-full p-1 border rounded modalidad-select">
                        <option value="">No asignada</option>
                        ${modalidadesOptions}
                    </select>
                </td>
                <td class="border px-2 py-1">
                    <select class="w-full p-1 border rounded opcion-titulacion-select" data-current-value="${solicitud.opcion_titulacion || ''}">
                        <option value="">Seleccionar...</option>
                        <!-- Options will be loaded dynamically -->
                    </select>
                </td>
                <td class="border px-2 py-1">
                    <select class="w-full p-1 border rounded responsable-select">
                        <option value="">No asignado</option>
                        ${oficinistasOptions}
                    </select>
                </td>
                <td class="border px-2 py-1">
                    <textarea class="w-full p-1 border rounded observacion-input" rows="2" placeholder="Añadir observación..."></textarea>
                </td>
                <td class="border px-2 py-1 text-center">
                    <button class="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded ver-observaciones-btn" data-id-alumno="${solicitud.cuenta}">Ver</button>
                </td>
                <td class="border px-2 py-1 text-center">${solicitud.dias_transcurridos} días</td>
                <td class="border px-2 py-1 text-center">
                    <button class="bg-green-500 hover:bg-green-600 text-white px-2 py-1 rounded guardar-cambios-btn">Guardar</button>
                </td>
            `;
            tablaSolicitudesBody.appendChild(row);
        });

        // Use event delegation for dynamically created elements
        tablaSolicitudesBody.addEventListener('change', async (e) => {
            if (e.target && e.target.classList.contains('modalidad-select')) {
                const row = e.target.closest('tr');
                const opcionSelect = row.querySelector('.opcion-titulacion-select');
                const idModalidad = e.target.value;

                opcionSelect.innerHTML = '<option value="">Cargando...</option>';

                if (!idModalidad) {
                    opcionSelect.innerHTML = '<option value="">Seleccionar...</option>';
                    return;
                }

                try {
                    const res = await fetch(`/api/opciones-titulacion/${idModalidad}`);
                    if (!res.ok) throw new Error('Failed to fetch options');
                    const opciones = await res.json();

                    opcionSelect.innerHTML = '<option value="">Seleccionar...</option>';
                    opciones.forEach(opcion => {
                        opcionSelect.innerHTML += `<option value="${opcion}">${opcion}</option>`;
                    });
                    // Preserve original value if possible
                    const currentValue = opcionSelect.dataset.currentValue;
                    if(opciones.includes(currentValue)) {
                        opcionSelect.value = currentValue;
                    }

                } catch (error) {
                    console.error('Error fetching titration options:', error);
                    opcionSelect.innerHTML = '<option value="">Error</option>';
                }
            }
        });
        
        // Trigger change event for all modality selects to load initial options
        document.querySelectorAll('.modalidad-select').forEach(select => {
            select.dispatchEvent(new Event('change'));
        });

        tablaSolicitudesBody.addEventListener('click', (e) => {
            const target = e.target;
            const row = target.closest('tr');
            if (!row) return;
            
            const idExpediente = row.dataset.idExpediente;

            if (target && target.classList.contains('guardar-cambios-btn')) {
                guardarCambios(idExpediente, row);
            }

            if (target && target.classList.contains('ver-observaciones-btn')) {
                const observacion = row.querySelector('.observacion-input').value;
                const idAlumno = target.dataset.idAlumno;

                if (observacion.trim()) {
                    if (confirm('Tiene una observación sin guardar. ¿Desea guardarla antes de continuar?')) {
                        guardarCambios(idExpediente, row);
                    } else {
                        window.location.href = `/observaciones?id_alumno=${idAlumno}`;
                    }
                } else {
                    window.location.href = `/observaciones?id_alumno=${idAlumno}`;
                }
            }
        });
    }

    fetchData();
});