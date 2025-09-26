// --- КОНСТАНТЫ И НАЧАЛЬНЫЕ ЗНАЧЕНИЯ ---
const INITIAL_USD = 10000;
const INITIAL_PRICE = 100.00; // Начальная цена Dancoin
const PRICE_UPDATE_INTERVAL = 3000; // Обновление курса каждые 3 секунды

let priceMode = 'NORMAL'; // 'NORMAL', 'BULL' (рост), или 'BEAR' (спад)

// --- ПЕРЕМЕННЫЕ СОСТОЯНИЯ (ХРАНЯТСЯ В LOCALSTORAGE) ---
let state = {
    usdBalance: INITIAL_USD,
    coinBalance: 0.00,
    currentPrice: INITIAL_PRICE,
    purchaseRecords: [], // { amount: number, price: number } - для расчета APP
    history: [],
    priceHistory: [{ time: new Date().toLocaleTimeString(), price: INITIAL_PRICE }] // История курса для графика
};

// --- DOM-ЭЛЕМЕНТЫ ---
const dom = {
    usdBalance: document.getElementById('usd-balance'),
    coinBalance: document.getElementById('coin-balance'),
    currentCourse: document.getElementById('current-course'),
    courseChange: document.getElementById('course-change'),
    avgPrice: document.getElementById('avg-price'),
    buyAmount: document.getElementById('buy-amount'),
    sellAmount: document.getElementById('sell-amount'),
    buyButton: document.getElementById('buy-button'),
    sellButton: document.getElementById('sell-button'),
    historyList: document.getElementById('history-list'),
    buyInfo: document.getElementById('buy-info'),
    sellInfo: document.getElementById('sell-info'),
    resetButton: document.getElementById('reset-button'),
    chartCanvas: document.getElementById('dancoin-chart'),
    
    // Новые кнопки режима
    modeBear: document.getElementById('mode-bear'),
    modeBull: document.getElementById('mode-bull'),
    modeNormal: document.getElementById('mode-normal')
};

let chartInstance; // Переменная для хранения экземпляра графика Chart.js

// --- ФУНКЦИИ ХРАНЕНИЯ ДАННЫХ ---
function loadState() {
    const savedState = localStorage.getItem('javikDancoinState');
    if (savedState) {
        const loadedState = JSON.parse(savedState);
        state.usdBalance = loadedState.usdBalance;
        state.coinBalance = loadedState.coinBalance;
        state.purchaseRecords = loadedState.purchaseRecords;
        state.history = loadedState.history;
        state.priceHistory = loadedState.priceHistory;
        state.currentPrice = state.priceHistory[state.priceHistory.length - 1].price; 
    }
    
    // Запускаем генерацию курса и график
    setupChart();
    updatePrice();
    setInterval(updatePrice, PRICE_UPDATE_INTERVAL);
    updateDisplay();
}

function saveState() {
    localStorage.setItem('javikDancoinState', JSON.stringify(state));
}

// --- ФУНКЦИИ ГРАФИКА ---
function setupChart() {
    // Внимание: для работы этой функции необходимо подключить библиотеку Chart.js в HTML
    if (typeof Chart === 'undefined') {
        console.warn("Chart.js не подключен. График не будет отображаться.");
        dom.chartCanvas.parentElement.innerHTML = '<p>Пожалуйста, подключите Chart.js для отображения графика.</p>';
        return;
    }
    
    // Инициализация Chart.js
    chartInstance = new Chart(dom.chartCanvas, {
        type: 'line',
        data: {
            labels: state.priceHistory.map(item => item.time),
            datasets: [{
                label: 'Цена Dancoin (USD)',
                data: state.priceHistory.map(item => item.price),
                borderColor: '#4CAF50',
                backgroundColor: 'rgba(76, 175, 80, 0.2)',
                borderWidth: 2,
                tension: 0.1,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: false,
                    title: { display: true, text: 'Цена (USD)' }
                },
                x: {
                    title: { display: true, text: 'Время' }
                }
            }
        }
    });
}

function updateChart() {
    if (!chartInstance) return;

    // Ограничиваем историю 100 точками
    const MAX_POINTS = 100;
    if (state.priceHistory.length > MAX_POINTS) {
        state.priceHistory = state.priceHistory.slice(-MAX_POINTS);
    }

    chartInstance.data.labels = state.priceHistory.map(item => item.time);
    chartInstance.data.datasets[0].data = state.priceHistory.map(item => item.price);
    chartInstance.update();
}


// --- ФУНКЦИИ ЛОГИКИ ТРЕНДА И ЦЕНЫ ---

/**
 * Генерирует новый курс Dancoin на основе предыдущего и режима цены
 */
function updatePrice() {
    let oldPrice = state.currentPrice;
    let changeRange = 0.04; // Базовый диапазон изменения (4%)
    let changeBias = 0; // Смещение для тренда

    // Установка смещения в зависимости от режима
    if (priceMode === 'BULL') {
        changeBias = 0.015; // Смещение 1.5% в сторону роста
    } else if (priceMode === 'BEAR') {
        changeBias = -0.015; // Смещение 1.5% в сторону спада
    }
    
    // Генерация случайного изменения (от -2% до +2%) + смещение
    let changePercent = (Math.random() * changeRange) - (changeRange / 2) + changeBias; 
    let newPrice = oldPrice * (1 + changePercent);
    
    newPrice = Math.max(0.01, newPrice); 
    
    state.currentPrice = parseFloat(newPrice.toFixed(2));
    
    // Обновляем историю курса
    state.priceHistory.push({
        time: new Date().toLocaleTimeString(),
        price: state.currentPrice
    });

    // Обновляем индикатор изменения курса
    const actualChangePercent = ((state.currentPrice - oldPrice) / oldPrice) * 100;
    dom.courseChange.textContent = `${actualChangePercent >= 0 ? '▲' : '▼'} ${actualChangePercent.toFixed(2)}%`;
    dom.courseChange.className = actualChangePercent >= 0 ? 'change positive' : 'change negative';
    
    updateChart();
    updateDisplay();
}


/**
 * Рассчитывает среднюю цену покупки (Average Purchase Price - APP)
 */
function calculateAPP() {
    if (state.coinBalance <= 0) return 0;
    
    let totalCost = 0;
    let totalAmount = 0;
    
    state.purchaseRecords.forEach(record => {
        totalCost += record.amount * record.price;
        totalAmount += record.amount;
    });
    
    return totalCost / totalAmount;
}


/**
 * Обновляет все отображаемые элементы на странице
 */
function updateDisplay() {
    const app = calculateAPP();
    
    dom.usdBalance.textContent = `$${state.usdBalance.toFixed(2)}`;
    dom.coinBalance.textContent = `${state.coinBalance.toFixed(2)} DC`;
    dom.currentCourse.textContent = `1 Dancoin = $${state.currentPrice.toFixed(2)}`;
    dom.avgPrice.textContent = `$${app.toFixed(2)}`;
    
    // Кнопки активности
    dom.buyButton.disabled = state.usdBalance < 1 || !dom.buyAmount.value;
    dom.sellButton.disabled = state.coinBalance <= 0 || !dom.sellAmount.value;
    
    renderHistory();
    saveState();
}

/**
 * Обновляет историю сделок
 */
function renderHistory() {
    dom.historyList.innerHTML = '';
    
    state.history.slice().reverse().forEach(item => { 
        const li = document.createElement('li');
        li.className = item.type === 'BUY' ? 'buy' : 'sell';
        
        let profitLossText = '';
        if (item.type === 'SELL' && item.profitLoss !== undefined) {
            const cls = item.profitLoss >= 0 ? 'profit' : 'loss';
            profitLossText = ` (<span class="${cls}">${item.profitLoss >= 0 ? '+' : ''}$${Math.abs(item.profitLoss).toFixed(2)}</span>)`;
        }

        li.innerHTML = `[${item.time}] **${item.type === 'BUY' ? 'Покупка' : 'Продажа'}**: ${item.amount.toFixed(2)} DC по цене $${item.price.toFixed(2)}. Итог: $${item.cost.toFixed(2)} ${profitLossText}`;
        dom.historyList.appendChild(li);
    });
}

// --- УПРАВЛЕНИЕ РЕЖИМАМИ ЦЕНЫ ---
function setPriceMode(mode) {
    priceMode = mode;
    
    // Удаляем класс 'active' со всех кнопок
    document.querySelectorAll('.mode-button').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Добавляем класс 'active' только нужной кнопке
    if (mode === 'BULL') {
        dom.modeBull.classList.add('active');
    } else if (mode === 'BEAR') {
        dom.modeBear.classList.add('active');
    } else {
        dom.modeNormal.classList.add('active');
    }
}

// --- ОБРАБОТЧИКИ СОБЫТИЙ ---

// Покупка
dom.buyButton.addEventListener('click', () => {
    const amountUSD = parseFloat(dom.buyAmount.value);
    if (isNaN(amountUSD) || amountUSD <= 0 || amountUSD > state.usdBalance) {
        alert("Некорректная сумма или недостаточно USD.");
        return;
    }
    
    const amountCoin = amountUSD / state.currentPrice;
    
    state.usdBalance -= amountUSD;
    state.coinBalance += amountCoin;
    
    // Запись для расчета APP
    state.purchaseRecords.push({ amount: amountCoin, price: state.currentPrice });

    // Запись в историю
    state.history.push({
        type: 'BUY',
        amount: amountCoin,
        price: state.currentPrice,
        cost: amountUSD,
        time: new Date().toLocaleTimeString()
    });
    
    dom.buyAmount.value = '';
    dom.buyInfo.textContent = '';
    updateDisplay();
});

// Продажа
dom.sellButton.addEventListener('click', () => {
    const amountCoin = parseFloat(dom.sellAmount.value);
    if (isNaN(amountCoin) || amountCoin <= 0 || amountCoin > state.coinBalance) {
        alert("Некорректное количество Dancoin.");
        return;
    }
    
    const revenueUSD = amountCoin * state.currentPrice;
    const app = calculateAPP(); 
    
    const purchaseCost = amountCoin * app;
    const profitLoss = revenueUSD - purchaseCost;
    
    let confirmationMessage = '';
    if (profitLoss < 0) {
        confirmationMessage = `ОСТОРОЖНО, вы уйдете в МИНУС на $${Math.abs(profitLoss).toFixed(2)}! Продолжить?`;
    } else {
        confirmationMessage = `УРА, вы в ПЛЮСЕ на $${profitLoss.toFixed(2)}! Продолжить?`;
    }

    if (!confirm(confirmationMessage)) {
        return; 
    }
    
    // Совершение сделки
    state.usdBalance += revenueUSD;
    state.coinBalance -= amountCoin;
    
    // Обновление purchaseRecords для сохранения APP оставшихся монет
    if (state.coinBalance > 0) {
        const remainingCost = (state.coinBalance + amountCoin) * app - amountCoin * state.currentPrice; 
        state.purchaseRecords = [{ amount: state.coinBalance, price: (remainingCost / state.coinBalance) }];
    } else {
        state.purchaseRecords = []; 
    }

    // Запись в историю
    state.history.push({
        type: 'SELL',
        amount: amountCoin,
        price: state.currentPrice,
        cost: revenueUSD,
        time: new Date().toLocaleTimeString(),
        profitLoss: profitLoss
    });

    dom.sellAmount.value = '';
    dom.sellInfo.textContent = '';
    updateDisplay();
});


// Предварительный расчет при вводе суммы продажи
dom.sellAmount.addEventListener('input', () => {
    const amountCoin = parseFloat(dom.sellAmount.value);
    const app = calculateAPP();
    const currentPrice = state.currentPrice;

    if (amountCoin > 0 && amountCoin <= state.coinBalance) {
        const purchaseCost = amountCoin * app;
        const revenueUSD = amountCoin * currentPrice;
        const profitLoss = revenueUSD - purchaseCost;
        
        dom.sellInfo.className = profitLoss >= 0 ? 'info-text profit' : 'info-text loss';
        dom.sellInfo.textContent = `Ожидаемая выручка: $${revenueUSD.toFixed(2)}. P&L: ${profitLoss >= 0 ? '+' : ''}$${profitLoss.toFixed(2)}`;
    } else {
        dom.sellInfo.textContent = '';
    }
});


// Предварительный расчет для покупки
dom.buyAmount.addEventListener('input', () => {
    const amountUSD = parseFloat(dom.buyAmount.value);
    if (amountUSD > 0 && amountUSD <= state.usdBalance) {
        const amountCoin = amountUSD / state.currentPrice;
        dom.buyInfo.className = 'info-text';
        dom.buyInfo.textContent = `Вы получите: ${amountCoin.toFixed(2)} Dancoin`;
    } else {
        dom.buyInfo.textContent = '';
    }
});


// Сброс прогресса
dom.resetButton.addEventListener('click', () => {
    if (confirm("Вы уверены, что хотите сбросить весь прогресс?")) {
        localStorage.removeItem('javikDancoinState');
        window.location.reload(); 
    }
});

// Обработчики кнопок режима
dom.modeBear.addEventListener('click', () => setPriceMode('BEAR'));
dom.modeBull.addEventListener('click', () => setPriceMode('BULL'));
dom.modeNormal.addEventListener('click', () => setPriceMode('NORMAL'));


// --- ИНИЦИАЛИЗАЦИЯ ---
setPriceMode('NORMAL'); 
loadState();