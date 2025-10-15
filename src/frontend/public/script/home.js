document.addEventListener('DOMContentLoaded', () => {
    const searchForm = document.getElementById('searchExpedienteForm');
    const searchResultsContainer = document.getElementById('searchResultsContainer');
    const expedienteDetailView = document.getElementById('expedienteDetailView');
    const searchResults = document.getElementById('searchResults');
    const carreraInput = document.getElementById('search_carrera_input');
    const carreraHiddenInput = document.getElementById('search_carrera_id');
    const carreraResults = document.getElementById('carrera-results');

    const statusSelect = document.getElementById('search_status');
    const modalidadSelect = document.getElementById('search_modalidad');
    const usuarioSelect = document.getElementById('search_usuario');

    // Cargar Estatus
    async function loadStatus() {
        try {
            const res = await fetch('/api/status'); // Asumiendo que este endpoint existe
            const statuses = await res.json();
            statuses.forEach(status => {
                const option = document.createElement('option');
                option.value = status.id_status;
                option.textContent = status.tipo_status;
                statusSelect.appendChild(option);
            });
        } catch (error) {
            console.error('Error al cargar estatus:', error);
        }
    }

    // Cargar Modalidades
    async function loadModalidades() {
        try {
            const res = await fetch('/api/modalidades'); // Asumiendo que este endpoint existe
            const modalidades = await res.json();
            // Usamos un Set para obtener nombres únicos de modalidad (los grupos)
            const nombresModalidades = [...new Set(modalidades.map(m => m.nombre))];
            nombresModalidades.forEach(nombre => {
                const option = document.createElement('option');
                option.value = nombre;
                option.textContent = nombre;
                modalidadSelect.appendChild(option);
            });
        } catch (error) {
            console.error('Error al cargar modalidades:', error);
        }
    }

    // Cargar Usuarios
    async function loadUsuarios() {
        // Este endpoint ya lo usamos en otras tablas
        const res = await fetch('/api/usuarios');
        const usuarios = await res.json();
        usuarios.forEach(usuario => {
            const option = document.createElement('option');
            option.value = usuario.id_usuario;
            option.textContent = usuario.nombre_completo;
            usuarioSelect.appendChild(option);
        });
    }

    loadStatus();
    loadModalidades();
    loadUsuarios();

    carreraInput.addEventListener('input', async () => {
        const searchTerm = carreraInput.value;
        if (searchTerm.length < 2) {
            carreraResults.innerHTML = '';
            carreraResults.classList.add('hidden');
            return;
        }

        try {
            const res = await fetch(`/api/carreras/search?term=${searchTerm}`);
            const carreras = await res.json();
            carreraResults.innerHTML = '';
            if (carreras.length > 0) {
                carreras.forEach(carrera => {
                    const div = document.createElement('div');
                    div.textContent = carrera.nombre;
                    div.className = 'p-2 hover:bg-gray-100 cursor-pointer';
                    div.addEventListener('click', () => {
                        carreraInput.value = carrera.nombre;
                        carreraHiddenInput.value = carrera.id;
                        carreraResults.classList.add('hidden');
                    });
                    carreraResults.appendChild(div);
                });
                carreraResults.classList.remove('hidden');
            } else {
                carreraResults.classList.add('hidden');
            }
        } catch (error) {
            console.error('Error al buscar carreras:', error);
        }
    });

    document.addEventListener('click', (e) => {
        if (!carreraInput.contains(e.target) && !carreraResults.contains(e.target)) {
            carreraResults.classList.add('hidden');
        }
    });

    // Añadir listener para la tecla "Enter" en los campos de búsqueda
    const inputs = searchForm.querySelectorAll('input, select');
    inputs.forEach(input => {
        input.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') {
                searchForm.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
            }
        });
    });

    const clearButton = document.getElementById('clearButton');
    if (clearButton) {
        clearButton.addEventListener('click', () => {
            searchForm.reset(); // Limpia todos los campos del formulario
            searchResultsContainer.innerHTML = '<p>Ingrese criterios de búsqueda para ver los resultados.</p>'; // Mensaje inicial
            const resultsCountElement = document.getElementById('search-results-count');
            if (resultsCountElement) resultsCountElement.textContent = ''; // Limpia el contador
            const navBadgeElement = document.getElementById('nav-badge-search');
            if (navBadgeElement) navBadgeElement.classList.add('hidden'); // Oculta la notificación de la barra de navegación
        });
    }

    searchForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(searchForm);
        const params = new URLSearchParams();
        for (const [key, value] of formData.entries()) {
            if (value) {
                params.append(key, value);
            }
        }

        try {
            const res = await fetch(`/api/expedientes/search?${params.toString()}`);
            const expedientes = await res.json();
            renderSearchResults(expedientes);
        } catch (error) {
            console.error('Error al buscar expedientes:', error);
            searchResultsContainer.innerHTML = '<p class="text-red-500">Error al realizar la búsqueda.</p>';
        }
    });

    function renderSearchResults(expedientes) {
        const resultsCountElement = document.getElementById('search-results-count');
        const navBadgeElement = document.getElementById('nav-badge-search');
        searchResultsContainer.innerHTML = '';

        const count = expedientes.length;
        if (resultsCountElement) {
            resultsCountElement.textContent = `${count} resultado${count !== 1 ? 's' : ''}`;
            resultsCountElement.className = 'text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-green-800 bg-green-200';
        }

        if (navBadgeElement) {
            if (count > 0) {
                navBadgeElement.textContent = count;
                navBadgeElement.classList.remove('hidden');
            } else {
                navBadgeElement.classList.add('hidden');
            }
        }

        if (expedientes.length === 0) {
            searchResultsContainer.innerHTML = '<p>No se encontraron expedientes con los criterios de búsqueda.</p>';
            if (resultsCountElement) resultsCountElement.textContent = '0 resultados';
            return;
        }

        expedientes.forEach(expediente => {
            const expedienteCard = document.createElement('div');
            expedienteCard.className = 'p-4 border rounded-md hover:bg-gray-50 cursor-pointer flex justify-between items-start';
            expedienteCard.dataset.idExpediente = expediente.id_expediente;

            let statusIndicator = '';
            // id_status: 10 = Finalizado, 11 = Cancelado. Cualquier otro es "En Proceso".
            if (expediente.id_status === 10) {
                statusIndicator = '<span class="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-green-600 bg-green-200">Finalizado</span>';
            } else if (expediente.id_status === 11) {
                statusIndicator = '<span class="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-red-600 bg-red-200">Cancelado</span>';
            } else {
                statusIndicator = '<span class="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-gray-600 bg-gray-200">En Proceso</span>';
            }

            let examenIndicator = '';
            if (expediente.tiene_examen_pendiente) {
                // Azul UNAM para examen pendiente
                examenIndicator = '<span class="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-blue-800 bg-blue-200">Examen Pendiente</span>';
            } else {
                // Gris para "No hay examen pendiente"
                examenIndicator = '<span class="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-gray-800 bg-gray-300">No hay examen pendiente</span>';
            }

            let observacionIndicator = '';
            if (expediente.tiene_observaciones_pendientes) {
                // Enlace dorado para observaciones pendientes
                observacionIndicator = `<a href="/observaciones?id_alumno=${expediente.id_alumno}" class="observacion-link text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-yellow-800 bg-yellow-200 hover:bg-yellow-300" title="Ir a observaciones">Observación Pendiente</a>`;
            } else {
                // Blanco y negro para "Sin Observaciones"
                observacionIndicator = '<span class="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-gray-800 bg-gray-300">Sin Observaciones</span>';
            }

            // Añadimos una clase y data-attributes al indicador de estatus para el evento de clic
            const statusId = `status-indicator-${expediente.id_expediente}`;
            statusIndicator = statusIndicator.replace('<span', `<span id="${statusId}" data-id-expediente="${expediente.id_expediente}"`);
            if (expediente.id_status !== 10 && expediente.id_status !== 11) {
                // Solo los expedientes "En Proceso" pueden ser cancelados desde aquí
                statusIndicator = statusIndicator.replace('class="', 'class="cursor-pointer hover:bg-gray-300 ');
            }

            expedienteCard.innerHTML = `
                <div>
                    <p class="font-bold">${expediente.nombre_completo}</p>
                    <p class="text-sm text-gray-600 italic">${expediente.id_alumno}</p>
                    <p class="text-sm text-gray-600">${expediente.carrera}</p>
                </div>
                <div class="text-center">
                    <p class="text-sm text-gray-500">Estatus: <span class="font-semibold">${expediente.estatus_actual || 'No definido'}</span></p>
                    <p class="text-sm text-gray-500">Modalidad: <span class="font-semibold">${expediente.modalidad || 'No definida'}</span></p>
                    <p class="text-sm text-gray-500">Opc de Tit.: <span class="font-semibold">${expediente.opcion_titulacion || 'No definida'}</span></p>
                    <p class="text-sm text-gray-500">Encargado: <span class="font-semibold">${expediente.usuario_encargado || 'No asignado'}</span></p>
                </div>
                <div class="flex-shrink-0 ml-4 flex flex-col items-end space-y-2">
                    ${statusIndicator}
                    ${observacionIndicator}
                    ${examenIndicator}
                </div>
            `;

            // Prevenir que el clic en los enlaces de los indicadores propague al contenedor principal
            expedienteCard.addEventListener('click', (e) => {
                if (e.target.closest('.observacion-link') || e.target.closest(`#${statusId}`)) { // Si se hizo clic en un indicador, no hacer nada más.
                    return;
                }

                const statusUrlMap = {
                    2: '/nuevas_solicitudes', // Nuevas Solicitudes
                    3: '/modalidad-uno',      // Modalidad 1
                    4: '/modalidad-dos',      // Modalidad 2
                    5: '/modalidad-tres',     // Modalidad 3
                    6: '/liberados',          // Liberados
                    7: '/examen-profesional', // Examen Profesional
                    8: '/impresion-acta',     // Impresión de Acta
                    9: '/envio-dgae',         // Envío DGAE
                    10: '/finalizados',        // Finalizados
                    11: '/cancelados'          // Cancelados
                };

                let targetUrl = '';
                const idStatus = expediente.id_status;

                if (statusUrlMap[idStatus]) {
                    targetUrl = statusUrlMap[idStatus];
                }

                if (targetUrl) {
                    // Redirigir a la página correcta con el filtro de número de cuenta
                    window.location.href = `${targetUrl}?cuenta=${expediente.id_alumno}`;
                } else {
                    alert(`No se pudo determinar la página para el estatus: ${expediente.estatus_actual}`);
                }
            });

            searchResultsContainer.appendChild(expedienteCard);

            // Añadir el listener para cancelar el expediente
            const statusElement = document.getElementById(statusId);
            if (statusElement && expediente.id_status !== 10 && expediente.id_status !== 11) {
                statusElement.addEventListener('click', async (e) => {
                    e.stopPropagation(); // Evitar que se dispare el click de la tarjeta
                    if (confirm('¿Quieres cancelar el expediente actual?')) {
                        try {
                            const res = await fetch('/api/expedientes/estatus', {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ ids: [expediente.id_expediente], id_status: 11 }) // 11 = Cancelado
                            });

                            if (!res.ok) {
                                const errorData = await res.json();
                                throw new Error(errorData.message || 'Error al cancelar el expediente.');
                            }
                            
                            alert('Expediente cancelado correctamente.');
                            expedienteCard.remove(); // Eliminar la tarjeta de la vista
                        } catch (error) {
                            console.error('Error:', error);
                            alert(`Error al cancelar el expediente: ${error.message}`);
                        }
                    }
                });
            }
        });
    }

    async function showExpedienteDetail(idExpediente) {
        try {
            const res = await fetch(`/api/expediente/${idExpediente}`);
            const expediente = await res.json();
            renderExpedienteDetail(expediente);
            searchResults.classList.add('hidden');
            expedienteDetailView.classList.remove('hidden');
        } catch (error) {
            console.error('Error al cargar el expediente:', error);
            expedienteDetailView.innerHTML = '<p class="text-red-500">Error al cargar el expediente.</p>';
        }
    }

    function renderExpedienteDetail(expediente) {
        // Aquí se renderizará la vista detallada del expediente
        expedienteDetailView.innerHTML = `
            <h2 class="text-2xl font-bold text-gray-800 mb-6">Detalle del Expediente</h2>
            <button id="backToSearch" class="mb-4 text-indigo-600 hover:underline">Volver a la búsqueda</button>
            <pre class="bg-gray-100 p-4 rounded-md">${JSON.stringify(expediente, null, 2)}</pre>
        `;

        document.getElementById('backToSearch').addEventListener('click', () => {
            expedienteDetailView.classList.add('hidden');
            searchResults.classList.remove('hidden');
        });
    }
});