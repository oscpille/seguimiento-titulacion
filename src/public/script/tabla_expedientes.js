  // Función para calcular días transcurridos desde una fecha fija
  function calcularDiasTranscurridos(fechaInicio) {
    const fechaInicioObj = new Date(fechaInicio);
    const hoy = new Date();
    const diferencia = hoy - fechaInicioObj;
    return Math.floor(diferencia / (1000 * 60 * 60 * 24));
  }

function verificarTurno(horaString) {
  // Crear un objeto Date con la hora proporcionada (hoy)
  const [horas, minutos] = horaString.split(':').map(Number);
  const fechaHora = new Date();
  fechaHora.setHours(horas, minutos, 0, 0);
  
  // Crear un objeto Date para las 2 PM (14:00)
  const dosPM = new Date();
  dosPM.setHours(14, 0, 0, 0);
  
  // Comparar las horas
  if (fechaHora < dosPM) {
    return "Matutino";
  } else {
    return "Verspertino";
  }
}

  // Función para cargar datos desde la API
  async function cargarDatos() {
    try {
      const response = await fetch('/api/nuevas_solicitudes',{
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      }); // Reemplaza con tu endpoint
      const data = await response.json();
      const tableBody = document.getElementById('table-body');
      const solicitudes = data.solicitudes;
      solicitudes.forEach(item => {
        const row = document.createElement('tr');
        row.className = 'hover:bg-gray-50';
        // Verificar el turno basado en la hora de la solicitud
        const turno = verificarTurno(item.horario.split(' - ')[0]);
        
        
        row.innerHTML = `
          <td class="py-2 px-4 border-b border-gray-200"><input value="${turno}"></td>
          <td class="py-2 px-4 border-b border-gray-200">${item.numero_cuenta || ''}</td>
          <td class="py-2 px-4 border-b border-gray-200">${item.nombre_alumno || ''}</td>
          <td class="py-2 px-4 border-b border-gray-200">${item.carrera || ''}</td>
          <td class="py-2 px-4 border-b border-gray-200">
            <select class="border rounded px-2 py-1 w-full opcion-titulacion" data-id="}">
              <option value="Tesis">Tesis</option>
              <option value="Examen General" >Examen General</option>
              <option value="Experiencia Profesional" >Experiencia Profesional</option>
              <!-- Agrega más opciones según necesites -->
            </select>
          </td>
          <td class="py-2 px-4 border-b border-gray-200">
            <input type="text" class="border rounded px-2 py-1 w-full responsable" value="" data-id="${item.id}">
          </td>
          <td class="py-2 px-4 border-b border-gray-200">
            <button class="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded historial-btn" data-id="${item.id}">
              Ver
            </button>
          </td>
          <td class="py-2 px-4 border-b border-gray-200">
            <textarea class="border rounded px-2 py-1 w-full observaciones" data-id="${item.id}">${item.observaciones || ''}</textarea>
          </td>
          <td class="py-2 px-4 border-b border-gray-200">${calcularDiasTranscurridos(item.fecha) || '0'}</td>
          <td class="py-2 px-4 border-b border-gray-200"><a class="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded" href="/api/crear_expediente">guardar</a></td>
        `;
        
        tableBody.appendChild(row);
      });

      // Agregar event listeners para los campos editables
      document.querySelectorAll('.opcion-titulacion').forEach(select => {
        select.addEventListener('change', function() {
          const id = this.getAttribute('data-id');
          const nuevoValor = this.value;
          // Aquí puedes hacer una llamada a la API para actualizar el valor
          console.log(`Actualizando opción de titulación para ID ${id}: ${nuevoValor}`);
        });
      });

      document.querySelectorAll('.responsable').forEach(input => {
        input.addEventListener('change', function() {
          const id = this.getAttribute('data-id');
          const nuevoValor = this.value;
          // Aquí puedes hacer una llamada a la API para actualizar el valor
          console.log(`Actualizando responsable para ID ${id}: ${nuevoValor}`);
        });
      });

      document.querySelectorAll('.observaciones').forEach(textarea => {
        textarea.addEventListener('change', function() {
          const id = this.getAttribute('data-id');
          const nuevoValor = this.value;
          // Aquí puedes hacer una llamada a la API para actualizar el valor
          console.log(`Actualizando observaciones para ID ${id}: ${nuevoValor}`);
        });
      });

      document.querySelectorAll('.historial-btn').forEach(button => {
        button.addEventListener('click', function() {
          const id = this.getAttribute('data-id');
          // Aquí puedes implementar la lógica para mostrar el historial
          console.log(`Mostrando historial para ID ${id}`);
        });
      });

    } catch (error) {
      console.error('Error al cargar los datos:', error);
    }
  }

  // Cargar datos cuando la página esté lista
  document.addEventListener('DOMContentLoaded', cargarDatos);