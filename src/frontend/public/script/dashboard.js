document.addEventListener('DOMContentLoaded', () => {
    // Gráfico de Estatus de Expedientes
    const estatusCtx = document.getElementById('estatusChart').getContext('2d');

    // Definir colores UNAM
    const unamBlue = 'rgba(30, 64, 175, 0.8)'; // Equivalente a blue-800
    const unamGold = 'rgba(253, 224, 71, 0.8)'; // Equivalente a yellow-300

    // Crear un array de colores alternados
    const barColors = dashboardData.estatus_expedientes.labels.map((_, index) => 
        index % 2 === 0 ? unamGold : unamBlue
    );

    new Chart(estatusCtx, {
        type: 'bar',
        data: {
            labels: dashboardData.estatus_expedientes.labels,
            datasets: [{
                label: 'No. de Expedientes',
                data: dashboardData.estatus_expedientes.data,
                backgroundColor: barColors,
                borderColor: 'black',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });

    // Gráfico de Modalidades Populares
    const modalidadesCtx = document.getElementById('modalidadesChart').getContext('2d');
    new Chart(modalidadesCtx, {
        type: 'doughnut',
        data: {
            labels: dashboardData.modalidades_populares.labels,
            datasets: [{
                label: 'Modalidades',
                data: dashboardData.modalidades_populares.data,
                backgroundColor: [
                    'rgba(139, 92, 246, 0.8)',  // Morado (se mantiene)
                    'rgba(249, 115, 22, 0.8)',  // Naranja
                    'rgba(20, 184, 166, 0.8)',  // Turquesa
                    'rgba(219, 39, 119, 0.8)',  // Rosa
                    'rgba(234, 179, 8, 0.8)',   // Dorado (se mantiene)

                ],
                hoverOffset: 4,
                borderColor: 'black',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
        }
    });
});