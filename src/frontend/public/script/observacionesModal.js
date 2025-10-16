console.log("observacionesModal.js loaded");

function initObservacionesModal() {
    // Inyectar CSS para el modal
    const modalStyle = document.createElement('style');
    modalStyle.textContent = `
        .modal-overlay {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.6);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 1000;
        }
        .modal-content {
            background-color: white;
            padding: 2rem;
            border-radius: 0.5rem;
            width: 90%;
            max-width: 500px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        }
        .modal-hidden {
            display: none;
        }
        .modal-buttons {
            display: flex;
            justify-content: space-between;
            margin-top: 1rem;
        }
    `;
    document.head.appendChild(modalStyle);

    // Inyectar HTML del modal al body
    const modalHTML = `
        <div id="observacionesModal" class="modal-overlay modal-hidden">
            <div class="modal-content">
                <h3 class="text-lg font-bold mb-4">Añadir Nota u Observación</h3>
                <textarea id="modalObservacionTextarea" class="w-full p-2 border rounded" rows="4" placeholder="Escribe tu comentario aquí..."></textarea>
                <div class="mt-4">
                    <label for="modalTipoObservacion" class="block text-sm font-medium text-gray-700">Dirigir a:</label>
                    <select id="modalTipoObservacion" class="w-full p-2 border rounded mt-1">
                        <!-- Opciones se cargarán dinámicamente -->
                    </select>
                </div>
                <div class="modal-buttons">
                    <button id="modalAceptarBtn" class="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded">Aceptar</button>
                    <button id="modalVerTodasBtn" class="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded">Todas las Observaciones</button>
                    <button id="modalCancelarBtn" class="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded">Cancelar</button>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

async function showObservacionesModal(options) {
    const { initialValue = '', idExpediente, idAlumno, idCita, onSave } = options;

    const modal = document.getElementById('observacionesModal');
    const textarea = document.getElementById('modalObservacionTextarea');
    const tipoSelect = document.getElementById('modalTipoObservacion');
    const aceptarBtn = document.getElementById('modalAceptarBtn');
    const verTodasBtn = document.getElementById('modalVerTodasBtn');
    const cancelarBtn = document.getElementById('modalCancelarBtn');

    // Cargar tipos de observación
    try {
        const res = await fetch('/api/tipos-observacion');
        if (!res.ok) throw new Error('No se pudieron cargar los tipos de observación');
        const tipos = await res.json();

        const sortOrder = ['Nota', 'Jefe de Área', 'Jefe de Sección', 'Revisión de Estudios', 'Servicios Escolares'];
        tipos.sort((a, b) => {
            const indexA = sortOrder.indexOf(a.tipo_observacion);
            const indexB = sortOrder.indexOf(b.tipo_observacion);

            if (indexA === -1) return 1;
            if (indexB === -1) return -1;

            return indexA - indexB;
        });

        tipoSelect.innerHTML = tipos.map(t => {
            const isNota = t.tipo_observacion === 'Nota';
            return `<option value="${t.id_tipo_observacion}" ${isNota ? 'selected' : ''}>${t.tipo_observacion}</option>`;
        }).join('');
    } catch (error) {
        console.error(error);
        tipoSelect.innerHTML = '<option value="">Error al cargar</option>';
    }

    textarea.value = initialValue;
    modal.classList.remove('modal-hidden');

    const closeModal = () => {
        modal.classList.add('modal-hidden');
        // Limpiar listeners para evitar duplicados
        aceptarBtn.replaceWith(aceptarBtn.cloneNode(true));
        verTodasBtn.replaceWith(verTodasBtn.cloneNode(true));
        cancelarBtn.replaceWith(cancelarBtn.cloneNode(true));
    };

    aceptarBtn.onclick = () => {
        const comentario = textarea.value;
        const idTipo = tipoSelect.value;
        // Siempre guardar, y si hay un callback 'onSave', pasarlo para que se ejecute al éxito.
        guardarObservacion(idAlumno, comentario, idTipo, idCita, onSave);
        closeModal();
    };

    verTodasBtn.onclick = () => {
        if (idAlumno) {
            window.location.href = `/observaciones?id_alumno=${idAlumno}`;
        } else {
            alert('No se pudo determinar el ID del alumno para esta fila.');
        }
    };

    cancelarBtn.onclick = closeModal;
}

async function guardarObservacion(id_alumno, detalle, id_tipo_observacion, id_cita, callback) {
    if (!detalle.trim()) {
        alert('Por favor, escriba un comentario.');
        return;
    }

    try {
        const res = await fetch('/api/observaciones', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                id_alumno, 
                id_tipo_observacion, 
                detalle,
                id_cita
            })
        });

        if (res.ok) {
            alert('Observación guardada correctamente.');
            if (callback) {
                callback(); // Ejecutar el callback para recargar la tabla
            }
        } else {
            const error = await res.json();
            alert(`Error al guardar la observación: ${error.message}`);
        }
    } catch (error) {
        console.error('Error al guardar la observación:', error);
        alert('Error al conectar con el servidor.');
    }
}

document.addEventListener('DOMContentLoaded', initObservacionesModal);

window.openObservacionModal = showObservacionesModal;
