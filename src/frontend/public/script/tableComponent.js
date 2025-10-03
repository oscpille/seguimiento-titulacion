class Table {
    constructor(options) {
        this.tbody = document.getElementById(options.tableBodyId);
        this.entriesPerPageSelect = document.getElementById(options.entriesPerPageSelectId);
        this.paginationControls = document.getElementById(options.paginationControlsId);
        this.apiEndpoint = options.apiEndpoint;
        this.columns = options.columns;
        this.rowGenerator = options.rowGenerator;

        this.currentPage = 1;
        this.entriesPerPage = 10;

        this.init();
    }

    init() {
        this.entriesPerPageSelect.addEventListener('change', (e) => {
            this.entriesPerPage = parseInt(e.target.value, 10);
            this.currentPage = 1;
            this.loadData();
        });

        this.loadData();
    }

    async loadData() {
        try {
            const url = `${this.apiEndpoint}?page=${this.currentPage}&limit=${this.entriesPerPage}`;
            const res = await fetch(url);
            if (!res.ok) {
                throw new Error(`Error HTTP: ${res.status}`);
            }
            const data = await res.json();
            this.renderTable(data.expedientes || data.citas || data.solicitudes || data.historial, data.total);
        } catch (error) {
            console.error(`Error loading data from ${this.apiEndpoint}:`, error);
            this.tbody.innerHTML = `<tr><td colspan="${this.columns.length}" class="text-center text-red-500">Error al cargar los datos.</td></tr>`;
        }
    }

    renderTable(data, total) {
        this.tbody.innerHTML = '';
        const headers = this.tbody.previousElementSibling.querySelector('tr');
        headers.innerHTML = this.columns.map(col => `<th class="px-2 py-2">${col}</th>`).join('');

        if (!data || data.length === 0) {
            this.tbody.innerHTML = `<tr><td colspan="${this.columns.length}" class="text-center">No hay datos disponibles.</td></tr>`;
            return;
        }

        data.forEach(item => {
            const row = document.createElement('tr');
            row.innerHTML = this.rowGenerator(item);
            this.tbody.appendChild(row);
        });

        this.renderPaginationControls(total);
    }

    renderPaginationControls(total) {
        if (!this.paginationControls) return;

        const totalPages = Math.ceil(total / this.entriesPerPage);
        this.paginationControls.innerHTML = '';

        const info = document.createElement('div');
        info.innerText = `Mostrando ${((this.currentPage - 1) * this.entriesPerPage) + 1} a ${Math.min(this.currentPage * this.entriesPerPage, total)} de ${total} entradas`;
        this.paginationControls.appendChild(info);

        const buttons = document.createElement('div');
        buttons.className = 'flex';

        const prevButton = document.createElement('button');
        prevButton.innerText = 'Anterior';
        prevButton.className = 'px-3 py-1 border rounded mr-2';
        prevButton.disabled = this.currentPage === 1;
        prevButton.addEventListener('click', () => { 
            if (this.currentPage > 1) { 
                this.currentPage--; 
                this.loadData(); 
            } 
        });
        buttons.appendChild(prevButton);

        for (let i = 1; i <= totalPages; i++) {
            const pageButton = document.createElement('button');
            pageButton.innerText = i;
            pageButton.className = `px-3 py-1 border rounded mr-2 ${i === this.currentPage ? 'bg-gray-800 text-white' : ''}`;
            pageButton.addEventListener('click', () => { 
                this.currentPage = i; 
                this.loadData(); 
            });
            buttons.appendChild(pageButton);
        }

        const nextButton = document.createElement('button');
        nextButton.innerText = 'Siguiente';
        nextButton.className = 'px-3 py-1 border rounded';
        nextButton.disabled = this.currentPage === totalPages;
        nextButton.addEventListener('click', () => { 
            if (this.currentPage < totalPages) { 
                this.currentPage++; 
                this.loadData(); 
            } 
        });
        buttons.appendChild(nextButton);

        this.paginationControls.appendChild(buttons);
    }
}
