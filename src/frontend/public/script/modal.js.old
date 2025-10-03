document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('observacionModal');
    const closeModalButton = document.getElementById('cancelarModal');
    const aceptarButton = document.getElementById('aceptarModal');
    const todasObsButton = document.getElementById('todasObservaciones');
    const tipoComentarioSelect = document.getElementById('tipoComentario');
    const comentarioText = document.getElementById('comentarioText');

    let currentExpedienteId = null;
    let currentAlumnoId = null;

    async function openModal(id_expediente, id_alumno) {
        currentExpedienteId = id_expediente;
        currentAlumnoId = id_alumno;
        comentarioText.value = '';

        try {
            const res = await fetch('/api/tipos-observacion');
            const tipos = await res.json();
            tipoComentarioSelect.innerHTML = '';
            tipos.forEach(tipo => {
                const option = document.createElement('option');
                option.value = tipo.id_tipo_observacion;
                option.textContent = tipo.tipo_observacion;
                tipoComentarioSelect.appendChild(option);
            });
        } catch (error) {
            console.error('Error al cargar los tipos de observación:', error);
        }

        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }

    function closeModal() {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }

    closeModalButton.addEventListener('click', closeModal);
    
    window.addEventListener('click', (event) => {
        if (event.target === modal) {
            closeModal();
        }
    });

    todasObsButton.addEventListener('click', () => {
        if (currentAlumnoId) {
            window.location.href = `/observaciones?id_alumno=${currentAlumnoId}`;
        }
    });

    aceptarButton.addEventListener('click', async () => {
        const id_tipo_observacion = tipoComentarioSelect.value;
        const detalle = comentarioText.value;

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
                    id_expediente: currentExpedienteId, 
                    id_tipo_observacion, 
                    detalle 
                })
            });

            if (res.ok) {
                alert('Observación guardada correctamente.');
                closeModal();
            } else {
                const error = await res.json();
                alert(`Error al guardar la observación: ${error.message}`);
            }
        } catch (error) {
            console.error('Error al guardar la observación:', error);
            alert('Error al conectar con el servidor.');
        }
    });

    // Exponer la función openModal globalmente para que se pueda llamar desde otras partes
    window.openObservacionModal = openModal;
});
