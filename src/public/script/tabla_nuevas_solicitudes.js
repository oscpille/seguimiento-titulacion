document.addEventListener('DOMContentLoaded', function () {
    Promise.all([
        fetch('/modalidades').then(res => res.json()),
        fetch('/modalidades/opciones').then(res => res.json())
    ]).then(([modalidadesData, opcionesData]) => {
        const modalidades = modalidadesData.map(m => ({ label: m.nombre_modalidad, value: m.id_modalidad }));
        const opcionesTitulacion = opcionesData.reduce((acc, opt) => {
            if (!acc[opt.id_modalidad]) {
                acc[opt.id_modalidad] = [];
            }
            acc[opt.id_modalidad].push({ label: opt.nombre_opcion, value: opt.id_opcion_titulacion });
            return acc;
        }, {});

        const allOpciones = opcionesData.reduce((acc, opt) => {
            acc[opt.id_opcion_titulacion] = opt.nombre_opcion;
            return acc;
        }, {});

        const modalidadesLookup = modalidades.reduce((acc, cur) => {
            acc[cur.value] = cur.label;
            return acc;
        }, {});

        var table = new Tabulator("#tablaNuevasSolicitudes", {
            height: "100%",
            layout: "fitColumns",
            movableColumns: true,
            ajaxURL: "/citas/nuevas",
            ajaxResponse: function(url, params, response) {
                response.forEach(function(row) {
                    row.opciones = opcionesTitulacion[row.id_modalidad] || [];
                });
                return response;
            },
            columns: [
                { title: "Expandir", formatter: "responsiveCollapse", width: 100, hozAlign: "center", resizable: false, headerSort: false },
                { title: "ID Cita", field: "id_cita", width: 100, hozAlign: "center", responsive: 0 },
                { title: "Matrícula", field: "matricula", width: 150, hozAlign: "center", responsive: 0 },
                { title: "Nombre", field: "nombre", width: 200, hozAlign: "center", responsive: 0 },
                { title: "Apellido Paterno", field: "apellido_paterno", width: 200, hozAlign: "center", responsive: 0 },
                { title: "Apellido Materno", field: "apellido_materno", width: 200, hozAlign: "center", responsive: 0 },
                { title: "Carrera", field: "carrera", width: 200, hozAlign: "center", responsive: 0 },
                {
                    title: "Modalidad",
                    field: "id_modalidad",
                    width: 200,
                    hozAlign: "center",
                    editor: "list",
                    editorParams: {
                        values: modalidades
                    },
                    formatter: "lookup",
                    formatterParams: {
                        values: modalidadesLookup
                    },
                    cellEdited: function(cell) {
                        var row = cell.getRow();
                        var id_modalidad = cell.getValue();
                        var opciones = opcionesTitulacion[id_modalidad] || [];
                        row.update({ opciones: opciones });
                        row.getCell("id_opcion_titulacion").setValue(null);
                    },
                    responsive: 0
                },
                {
                    title: "Opción de Titulación",
                    field: "id_opcion_titulacion",
                    width: 250,
                    hozAlign: "center",
                    editor: "list",
                    editorParams: {
                        valuesLookup: "opciones"
                    },
                    formatter: "lookup",
                    formatterParams: {
                        values: allOpciones
                    },
                    responsive: 0
                },
                {
                    title: "Guardar",
                    formatter: function (cell, formatterParams, onRendered) {
                        return "<button class='button is-small is-primary'>Guardar</button>";
                    },
                    width: 100,
                    hozAlign: "center",
                    cellClick: function (e, cell) {
                        var data = cell.getRow().getData();
                        
                        fetch('/citas/' + data.id_cita, {
                            method: 'PUT',
                            headers: {
                                'Content-Type': 'application/json',
                            },
                            body: JSON.stringify({
                                id_modalidad: data.id_modalidad,
                                id_opcion_titulacion: data.id_opcion_titulacion
                            }),
                        })
                        .then(response => {
                            if (!response.ok) {
                                throw new Error('Network response was not ok');
                            }
                            return response.json();
                        })
                        .then(data => {
                            console.log('Success:', data);
                            alert("Guardado con éxito");
                        })
                        .catch((error) => {
                            console.error('Error:', error);
                            alert("Error al guardar");
                        });
                    },
                    responsive: 1
                },
            ],
            responsiveLayout: "collapse",
            responsiveLayoutCollapseStartOpen: false,
            responsiveLayoutCollapseFormatter: function (data) {
                var list = document.createElement("ul");
                data.forEach(function (col) {
                    var item = document.createElement("li");
                    item.innerHTML = "<strong>" + col.title + "</strong>: " + col.value;
                    list.appendChild(item);
                });
                return list;
            }
        });
    }).catch(error => console.error("Error fetching data:", error));
});