document.addEventListener('DOMContentLoaded', () => {
    // Gráfico de Estatus de Expedientes
    const estatusCtx = document.getElementById('estatusChart').getContext('2d');
    new Chart(estatusCtx, {
        type: 'bar',
        data: {
            labels: dashboardData.estatus_expedientes.labels,
            datasets: [{
                label: 'No. de Expedientes',
                data: dashboardData.estatus_expedientes.data,
                backgroundColor: 'rgba(59, 130, 246, 0.7)',
                borderColor: 'rgba(59, 130, 246, 1)',
                borderWidth: 1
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
                    'rgba(59, 130, 246, 0.8)',
                    'rgba(234, 179, 8, 0.8)',
                    'rgba(34, 197, 94, 0.8)',
                    'rgba(239, 68, 68, 0.8)',
                    'rgba(139, 92, 246, 0.8)',
                ],
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
        }
    });
});