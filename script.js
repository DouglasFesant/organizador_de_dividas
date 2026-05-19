// Estado da aplicação
let debts = [];
let incomes = [];
let currentDebtFilter = 'all';
let currentDebtMonth = 'all';
let currentDebtYear = 'all';
let currentIncomeFilter = 'all';
let currentIncomeMonth = 'all';
let currentIncomeYear = 'all';
let charts = {
    typeChart: null,
    incomeTypeChart: null,
    comparisonChart: null,
    timelineChart: null
};

// Inicializar a aplicação
document.addEventListener('DOMContentLoaded', () => {
    loadFromStorage();
    setupEventListeners();
    populateDateFilters();
    renderDebts();
    renderIncomes();
    updateStats();
    updateCharts();
});

// Event Listeners
function setupEventListeners() {
    // Formulários
    document.getElementById('debtForm').addEventListener('submit', handleAddDebt);
    document.getElementById('incomeForm').addEventListener('submit', handleAddIncome);

    // Filtros de dívidas
    document.querySelectorAll('.filter-btn:not(.income-filter)').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-btn:not(.income-filter)').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            currentDebtFilter = e.target.dataset.filter;
            renderDebts();
        });
    });

    // Filtros de mês/ano de dívidas
    document.getElementById('debtMonthFilter').addEventListener('change', (e) => {
        currentDebtMonth = e.target.value;
        renderDebts();
    });

    document.getElementById('debtYearFilter').addEventListener('change', (e) => {
        currentDebtYear = e.target.value;
        renderDebts();
    });

    // Filtros de ganhos
    document.querySelectorAll('.income-filter').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.income-filter').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            currentIncomeFilter = e.target.dataset.filter;
            renderIncomes();
        });
    });

    // Filtros de mês/ano de ganhos
    document.getElementById('incomeMonthFilter').addEventListener('change', (e) => {
        currentIncomeMonth = e.target.value;
        renderIncomes();
    });

    document.getElementById('incomeYearFilter').addEventListener('change', (e) => {
        currentIncomeYear = e.target.value;
        renderIncomes();
    });
}

function getMonthName(monthNumber) {
    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    return months[Number(monthNumber) - 1] || '---';
}

function getFilteredDebts() {
    return debts.filter(debt => {
        const debtDate = new Date(debt.dueDate);
        const debtMonth = String(debtDate.getMonth() + 1).padStart(2, '0');
        const debtYear = String(debtDate.getFullYear());

        if (currentDebtFilter === 'fixed' && debt.type !== 'fixed') return false;
        if (currentDebtFilter === 'variable' && debt.type !== 'variable') return false;
        if (currentDebtFilter === 'due') {
            const today = new Date().toISOString().split('T')[0];
            if (debt.dueDate > today) return false;
        }
        if (currentDebtMonth !== 'all' && debtMonth !== currentDebtMonth) return false;
        if (currentDebtYear !== 'all' && debtYear !== currentDebtYear) return false;
        return true;
    });
}

function getFilteredIncomes() {
    return incomes.filter(income => {
        const incomeDate = new Date(income.date);
        const incomeMonth = String(incomeDate.getMonth() + 1).padStart(2, '0');
        const incomeYear = String(incomeDate.getFullYear());

        if (currentIncomeFilter === 'fixed' && income.type !== 'fixed') return false;
        if (currentIncomeFilter === 'variable' && income.type !== 'variable') return false;
        if (currentIncomeMonth !== 'all' && incomeMonth !== currentIncomeMonth) return false;
        if (currentIncomeYear !== 'all' && incomeYear !== currentIncomeYear) return false;
        return true;
    });
}

function populateDateFilters() {
    const debtMonthSet = new Set(['all']);
    const debtYearSet = new Set(['all']);
    const incomeMonthSet = new Set(['all']);
    const incomeYearSet = new Set(['all']);

    debts.forEach(debt => {
        const date = new Date(debt.dueDate);
        if (isNaN(date)) return;
        debtMonthSet.add(String(date.getMonth() + 1).padStart(2, '0'));
        debtYearSet.add(String(date.getFullYear()));
    });

    incomes.forEach(income => {
        const date = new Date(income.date);
        if (isNaN(date)) return;
        incomeMonthSet.add(String(date.getMonth() + 1).padStart(2, '0'));
        incomeYearSet.add(String(date.getFullYear()));
    });

    const debtMonthFilter = document.getElementById('debtMonthFilter');
    const debtYearFilter = document.getElementById('debtYearFilter');
    const incomeMonthFilter = document.getElementById('incomeMonthFilter');
    const incomeYearFilter = document.getElementById('incomeYearFilter');

    const sortedDebtMonths = [...debtMonthSet].filter(v => v !== 'all').sort((a, b) => a - b);
    const sortedDebtYears = [...debtYearSet].filter(v => v !== 'all').sort((a, b) => a - b);
    const sortedIncomeMonths = [...incomeMonthSet].filter(v => v !== 'all').sort((a, b) => a - b);
    const sortedIncomeYears = [...incomeYearSet].filter(v => v !== 'all').sort((a, b) => a - b);

    debtMonthFilter.innerHTML = '<option value="all">Todos</option>' + sortedDebtMonths.map(month => `<option value="${month}">${getMonthName(month)}</option>`).join('');
    debtYearFilter.innerHTML = '<option value="all">Todos</option>' + sortedDebtYears.map(year => `<option value="${year}">${year}</option>`).join('');
    incomeMonthFilter.innerHTML = '<option value="all">Todos</option>' + sortedIncomeMonths.map(month => `<option value="${month}">${getMonthName(month)}</option>`).join('');
    incomeYearFilter.innerHTML = '<option value="all">Todos</option>' + sortedIncomeYears.map(year => `<option value="${year}">${year}</option>`).join('');

    debtMonthFilter.value = currentDebtMonth;
    debtYearFilter.value = currentDebtYear;
    incomeMonthFilter.value = currentIncomeMonth;
    incomeYearFilter.value = currentIncomeYear;
}

// Adicionar nova dívida
function handleAddDebt(e) {
    e.preventDefault();

    const name = document.getElementById('name').value;
    const type = document.getElementById('type').value;
    const value = parseFloat(document.getElementById('value').value);
    const dueDate = document.getElementById('dueDate').value;
    const spendDate = document.getElementById('spendDate').value || new Date().toISOString().split('T')[0];
    const description = document.getElementById('description').value;

    if (!name || !type || isNaN(value) || value <= 0 || !dueDate) {
        alert('Por favor, preencha todos os campos obrigatórios corretamente!');
        return;
    }

    const newDebt = {
        id: Date.now(),
        name,
        type,
        value,
        dueDate,
        spendDate,
        description,
        createdAt: new Date().toISOString()
    };

    debts.push(newDebt);
    saveToStorage();
    populateDateFilters();
    renderDebts();
    updateStats();
    updateCharts();

    // Limpar formulário
    document.getElementById('debtForm').reset();

    // Feedback visual
    showNotification('Dívida adicionada com sucesso!', 'success');
}

// Deletar dívida
function deleteDebt(id) {
    if (confirm('Tem certeza que deseja deletar esta dívida?')) {
        debts = debts.filter(debt => debt.id !== id);
        saveToStorage();
        populateDateFilters();
        renderDebts();
        updateStats();
        updateCharts();
        showNotification('Dívida removida!', 'success');
    }
}

// Editar dívida
function editDebt(id) {
    const debt = debts.find(d => d.id === id);
    if (!debt) return;

    document.getElementById('name').value = debt.name;
    document.getElementById('type').value = debt.type;
    document.getElementById('value').value = debt.value;
    document.getElementById('dueDate').value = debt.dueDate;
    document.getElementById('spendDate').value = debt.spendDate;
    document.getElementById('description').value = debt.description;

    // Scroll para o formulário
    document.querySelector('.form-section').scrollIntoView({ behavior: 'smooth' });

    // Deletar a dívida antiga
    deleteDebt(id);
}

// Renderizar lista de dívidas
function renderDebts() {
    const debtsList = document.getElementById('debtsList');
    const filteredDebts = getFilteredDebts();

    if (filteredDebts.length === 0) {
        debtsList.innerHTML = '<p class="empty-message">Nenhuma dívida encontrada neste período e categoria.</p>';
        return;
    }

    debtsList.innerHTML = filteredDebts.map(debt => `
        <div class="debt-card">
            <div class="debt-header">
                <div class="debt-name">${escapeHtml(debt.name)}</div>
                <span class="debt-type ${debt.type}">${debt.type === 'fixed' ? 'Fixa' : 'Variável'}</span>
            </div>
            <div class="debt-value">R$ ${debt.value.toFixed(2).replace('.', ',')}</div>
            <div class="debt-info">
                <strong>📅 Vencimento:</strong> ${formatDate(debt.dueDate)}
            </div>
            <div class="debt-info">
                <strong>💰 Gasto em:</strong> ${formatDate(debt.spendDate)}
            </div>
            ${debt.description ? `
                <div class="debt-description">
                    <strong>Descrição:</strong> ${escapeHtml(debt.description)}
                </div>
            ` : ''}
            <div class="debt-actions">
                <button class="btn-edit" onclick="editDebt(${debt.id})">Editar</button>
                <button class="btn-delete" onclick="deleteDebt(${debt.id})">Deletar</button>
            </div>
        </div>
    `).join('');
}

// ==================== GANHOS ====================

// Adicionar novo ganho
function handleAddIncome(e) {
    e.preventDefault();

    const name = document.getElementById('incomeName').value;
    const type = document.getElementById('incomeType').value;
    const value = parseFloat(document.getElementById('incomeValue').value);
    const date = document.getElementById('incomeDate').value;
    const receiveDate = document.getElementById('incomeReceiveDate').value || new Date().toISOString().split('T')[0];
    const description = document.getElementById('incomeDescription').value;

    if (!name || !type || isNaN(value) || value <= 0 || !date) {
        alert('Por favor, preencha todos os campos obrigatórios corretamente!');
        return;
    }

    const newIncome = {
        id: Date.now(),
        name,
        type,
        value,
        date,
        receiveDate,
        description,
        createdAt: new Date().toISOString()
    };

    incomes.push(newIncome);
    saveToStorage();
    populateDateFilters();
    renderIncomes();
    updateStats();
    updateCharts();

    document.getElementById('incomeForm').reset();
    showNotification('Ganho adicionado com sucesso!', 'success');
}

// Deletar ganho
function deleteIncome(id) {
    if (confirm('Tem certeza que deseja deletar este ganho?')) {
        incomes = incomes.filter(income => income.id !== id);
        saveToStorage();
        populateDateFilters();
        renderIncomes();
        updateStats();
        updateCharts();
        showNotification('Ganho removido!', 'success');
    }
}

// Editar ganho
function editIncome(id) {
    const income = incomes.find(i => i.id === id);
    if (!income) return;

    document.getElementById('incomeName').value = income.name;
    document.getElementById('incomeType').value = income.type;
    document.getElementById('incomeValue').value = income.value;
    document.getElementById('incomeDate').value = income.date;
    document.getElementById('incomeReceiveDate').value = income.receiveDate;
    document.getElementById('incomeDescription').value = income.description;

    document.querySelector('.income-form').scrollIntoView({ behavior: 'smooth' });
    deleteIncome(id);
}

// Renderizar lista de ganhos
function renderIncomes() {
    const incomeList = document.getElementById('incomeList');
    const filteredIncomes = getFilteredIncomes();

    if (filteredIncomes.length === 0) {
        incomeList.innerHTML = '<p class="empty-message">Nenhum ganho encontrado neste período e categoria.</p>';
        return;
    }

    incomeList.innerHTML = filteredIncomes.map(income => `
        <div class="debt-card income-card">
            <div class="debt-header">
                <div class="debt-name">${escapeHtml(income.name)}</div>
                <span class="debt-type ${income.type}">${income.type === 'fixed' ? 'Fixo' : 'Variável'}</span>
            </div>
            <div class="debt-value" style="color: var(--success-color);">R$ ${income.value.toFixed(2).replace('.', ',')}</div>
            <div class="debt-info">
                <strong>📅 Recebimento:</strong> ${formatDate(income.date)}
            </div>
            <div class="debt-info">
                <strong>💵 Recebido em:</strong> ${formatDate(income.receiveDate)}
            </div>
            ${income.description ? `
                <div class="debt-description">
                    <strong>Descrição:</strong> ${escapeHtml(income.description)}
                </div>
            ` : ''}
            <div class="debt-actions">
                <button class="btn-edit" onclick="editIncome(${income.id})">Editar</button>
                <button class="btn-delete" onclick="deleteIncome(${income.id})">Deletar</button>
            </div>
        </div>
    `).join('');
}

// ==================== ESTATÍSTICAS ====================

// Atualizar estatísticas
function updateStats() {
    const visibleDebts = getFilteredDebts();
    const visibleIncomes = getFilteredIncomes();

    const totalDebts = visibleDebts.reduce((sum, d) => sum + d.value, 0);
    const fixedDebts = visibleDebts.filter(d => d.type === 'fixed').reduce((sum, d) => sum + d.value, 0);
    const variableDebts = visibleDebts.filter(d => d.type === 'variable').reduce((sum, d) => sum + d.value, 0);

    const totalIncomes = visibleIncomes.reduce((sum, i) => sum + i.value, 0);
    const fixedIncomes = visibleIncomes.filter(i => i.type === 'fixed').reduce((sum, i) => sum + i.value, 0);
    const variableIncomes = visibleIncomes.filter(i => i.type === 'variable').reduce((sum, i) => sum + i.value, 0);

    const balance = totalIncomes - totalDebts;

    document.getElementById('totalIncome').textContent = `R$ ${totalIncomes.toFixed(2).replace('.', ',')}`;
    document.getElementById('fixedIncome').textContent = `R$ ${fixedIncomes.toFixed(2).replace('.', ',')}`;
    document.getElementById('variableIncome').textContent = `R$ ${variableIncomes.toFixed(2).replace('.', ',')}`;

    document.getElementById('totalDebts').textContent = `R$ ${totalDebts.toFixed(2).replace('.', ',')}`;
    document.getElementById('fixedTotal').textContent = `R$ ${fixedDebts.toFixed(2).replace('.', ',')}`;
    document.getElementById('variableTotal').textContent = `R$ ${variableDebts.toFixed(2).replace('.', ',')}`;

    const balanceElement = document.getElementById('balance');
    balanceElement.textContent = `R$ ${balance.toFixed(2).replace('.', ',')}`;
    balanceElement.style.color = balance >= 0 ? 'var(--success-color)' : 'var(--danger-color)';
}

// ==================== GRÁFICOS ====================

// Atualizar todos os gráficos
function updateCharts() {
    updateTypeChart();
    updateIncomeTypeChart();
    updateComparisonChart();
    updateTimelineChart();
}

// Gráfico de distribuição de dívidas por tipo
function updateTypeChart() {
    const ctx = document.getElementById('typeChart').getContext('2d');
    
    const fixedTotal = debts.filter(d => d.type === 'fixed').reduce((sum, d) => sum + d.value, 0);
    const variableTotal = debts.filter(d => d.type === 'variable').reduce((sum, d) => sum + d.value, 0);

    if (charts.typeChart) {
        charts.typeChart.destroy();
    }

    charts.typeChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Dívidas Fixas', 'Dívidas Variáveis'],
            datasets: [{
                data: [fixedTotal, variableTotal],
                backgroundColor: ['#667eea', '#f6ad55'],
                borderColor: '#ffffff',
                borderWidth: 3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        font: { size: 12, weight: 'bold' },
                        padding: 15
                    }
                }
            }
        }
    });
}

// Gráfico de distribuição de ganhos por tipo
function updateIncomeTypeChart() {
    const ctx = document.getElementById('incomeTypeChart').getContext('2d');
    
    const fixedTotal = incomes.filter(i => i.type === 'fixed').reduce((sum, i) => sum + i.value, 0);
    const variableTotal = incomes.filter(i => i.type === 'variable').reduce((sum, i) => sum + i.value, 0);

    if (charts.incomeTypeChart) {
        charts.incomeTypeChart.destroy();
    }

    charts.incomeTypeChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Ganhos Fixos', 'Ganhos Variáveis'],
            datasets: [{
                data: [fixedTotal, variableTotal],
                backgroundColor: ['#48bb78', '#38a169'],
                borderColor: '#ffffff',
                borderWidth: 3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        font: { size: 12, weight: 'bold' },
                        padding: 15
                    }
                }
            }
        }
    });
}

// Gráfico comparativo: Ganhos vs Dívidas
function updateComparisonChart() {
    const ctx = document.getElementById('comparisonChart').getContext('2d');
    
    const totalDebts = debts.reduce((sum, d) => sum + d.value, 0);
    const totalIncomes = incomes.reduce((sum, i) => sum + i.value, 0);

    if (charts.comparisonChart) {
        charts.comparisonChart.destroy();
    }

    charts.comparisonChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Ganhos', 'Dívidas', 'Saldo'],
            datasets: [{
                label: 'Valores (R$)',
                data: [totalIncomes, totalDebts, totalIncomes - totalDebts],
                backgroundColor: [
                    'rgba(72, 187, 120, 0.8)',
                    'rgba(245, 101, 101, 0.8)',
                    totalIncomes - totalDebts >= 0 ? 'rgba(102, 126, 234, 0.8)' : 'rgba(237, 137, 54, 0.8)'
                ],
                borderColor: [
                    'rgb(56, 161, 105)',
                    'rgb(229, 62, 62)',
                    totalIncomes - totalDebts >= 0 ? 'rgb(79, 102, 215)' : 'rgb(217, 119, 6)'
                ],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            indexAxis: 'x',
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return 'R$ ' + value.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
                        }
                    }
                }
            },
            plugins: {
                legend: {
                    labels: {
                        font: { size: 12, weight: 'bold' }
                    }
                }
            }
        }
    });
}

// Gráfico de curva financeira ao longo do tempo
function updateTimelineChart() {
    const ctx = document.getElementById('timelineChart').getContext('2d');

    // Combinar datas de dívidas e ganhos
    const allDates = {};
    
    debts.forEach(debt => {
        const date = new Date(debt.dueDate);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        allDates[monthKey] = allDates[monthKey] || { debts: 0, incomes: 0 };
        allDates[monthKey].debts += debt.value;
    });

    incomes.forEach(income => {
        const date = new Date(income.date);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        allDates[monthKey] = allDates[monthKey] || { debts: 0, incomes: 0 };
        allDates[monthKey].incomes += income.value;
    });

    const sortedMonths = Object.keys(allDates).sort();
    let cumulativeDebts = 0;
    let cumulativeIncomes = 0;
    const cumulativeDebtsData = [];
    const cumulativeIncomesData = [];
    const balanceData = [];

    sortedMonths.forEach(month => {
        cumulativeDebts += allDates[month].debts;
        cumulativeIncomes += allDates[month].incomes;
        cumulativeDebtsData.push(cumulativeDebts);
        cumulativeIncomesData.push(cumulativeIncomes);
        balanceData.push(cumulativeIncomes - cumulativeDebts);
    });

    if (charts.timelineChart) {
        charts.timelineChart.destroy();
    }

    charts.timelineChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: sortedMonths.map(m => {
                const [year, month] = m.split('-');
                return `${month}/${year}`;
            }),
            datasets: [
                {
                    label: 'Ganhos Acumulados (R$)',
                    data: cumulativeIncomesData,
                    borderColor: '#48bb78',
                    backgroundColor: 'rgba(72, 187, 120, 0.05)',
                    borderWidth: 3,
                    fill: false,
                    tension: 0.4,
                    pointRadius: 5,
                    pointBackgroundColor: '#48bb78',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2
                },
                {
                    label: 'Dívidas Acumuladas (R$)',
                    data: cumulativeDebtsData,
                    borderColor: '#f56565',
                    backgroundColor: 'rgba(245, 101, 101, 0.05)',
                    borderWidth: 3,
                    fill: false,
                    tension: 0.4,
                    pointRadius: 5,
                    pointBackgroundColor: '#f56565',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2
                },
                {
                    label: 'Saldo (R$)',
                    data: balanceData,
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 5,
                    pointBackgroundColor: '#667eea',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    labels: {
                        font: { size: 12, weight: 'bold' }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return 'R$ ' + value.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
                        }
                    }
                }
            }
        }
    });
}

// ==================== ARMAZENAMENTO ====================

// Salvar dados no localStorage
function saveToStorage() {
    localStorage.setItem('debts', JSON.stringify(debts));
    localStorage.setItem('incomes', JSON.stringify(incomes));
}

// Carregar dados do localStorage
function loadFromStorage() {
    const storedDebts = localStorage.getItem('debts');
    const storedIncomes = localStorage.getItem('incomes');
    debts = storedDebts ? JSON.parse(storedDebts) : [];
    incomes = storedIncomes ? JSON.parse(storedIncomes) : [];
}

// Funções auxiliares
function formatDate(dateString) {
    const options = { day: '2-digit', month: '2-digit', year: 'numeric' };
    return new Date(dateString + 'T00:00:00').toLocaleDateString('pt-BR', options);
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

function showNotification(message, type = 'info') {
    // Criar elemento de notificação
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        background: ${type === 'success' ? '#48bb78' : '#667eea'};
        color: white;
        border-radius: 8px;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        z-index: 999;
        font-weight: 600;
        animation: slideIn 0.3s ease-out;
    `;
    notification.textContent = message;

    // Adicionar estilo de animação
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from {
                transform: translateX(400px);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
    `;
    if (!document.querySelector('style[data-notification]')) {
        style.setAttribute('data-notification', 'true');
        document.head.appendChild(style);
    }

    document.body.appendChild(notification);

    // Remover após 3 segundos
    setTimeout(() => {
        notification.style.animation = 'slideIn 0.3s ease-out reverse';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}