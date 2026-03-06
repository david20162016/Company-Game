const gameState = {
    player: {
        name: "",
        logo: "⚡",
        factoryType: ""
    },
    capital: 300000,
    reputation: 10,
    companyName: "",
    employees: [],
    products: [], // Each item: { name, quality, stock: 0, price }
    date: { month: 0, year: 1 },
    initialized: false,
    machineryHealth: 100,
    itemDevTimer: 300, // 5 minutes in seconds
    productionTimer: 5, // Production tick every 5s
    managerTimer: 45, // Manager suggests something every 45s
    suggestedDesign: null,
    countries: [
        { name: "USA", multi: 1.5, emoji: "🇺🇸" },
        { name: "Japan", multi: 1.8, emoji: "🇯🇵" },
        { name: "Germany", multi: 1.4, emoji: "🇩🇪" },
        { name: "UK", multi: 1.3, emoji: "🇬🇧" },
        { name: "Brazil", multi: 1.1, emoji: "🇧🇷" }
    ],
    selectedOrder: null,
    selectedProduct: null,
    stats: {
        totalRevenue: 0,
        totalBurn: 0
    },
    stocks: [
        { symbol: "TOYC", name: "ToyCorp Global", price: 150, change: 0, history: [] },
        { symbol: "AUTO", name: "Machinery Systems", price: 240, change: 0, history: [] },
        { symbol: "PLAY", name: "PlayTime Ind.", price: 85, change: 0, history: [] },
        { symbol: "SHIP", name: "Global Logistics", price: 320, change: 0, history: [] },
        { symbol: "TECH", name: "Silicon Foundries", price: 410, change: 0, history: [] }
    ],
    portfolio: {}, // { symbol: { shares, avgPrice } }
    ui: {
        currentTab: 'dashboard',
        devProgress: 0
    }
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// Initialize game
function init() {
    setupInitialization();
    setupEventListeners();
}

function setupInitialization() {
    const logoOptions = document.querySelectorAll('.logo-option');
    logoOptions.forEach(opt => {
        opt.addEventListener('click', () => {
            logoOptions.forEach(o => o.classList.remove('selected'));
            opt.classList.add('selected');
            gameState.player.logo = opt.dataset.logo;
        });
    });

    const initForm = document.getElementById('init-form');
    initForm.addEventListener('submit', (e) => {
        e.preventDefault();

        gameState.player.name = document.getElementById('player-name-input').value;
        gameState.companyName = document.getElementById('company-name-input').value;
        gameState.player.factoryType = document.getElementById('factory-type-input').value;

        launchGame();
    });
}

function launchGame() {
    gameState.initialized = true;
    document.getElementById('init-overlay').style.display = 'none';
    document.getElementById('main-game').style.display = 'flex';

    document.getElementById('company-logo-display').innerText = gameState.player.logo;
    document.getElementById('display-company-name').innerText = gameState.companyName;
    document.getElementById('display-owner-name').innerText = gameState.player.name;
    document.getElementById('display-factory-type').innerText = gameState.player.factoryType + " Factory";

    updateUI();
    gameLoop();
}

function setupEventListeners() {
    // Tab switching
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tabName = e.target.dataset.tab;
            switchTab(tabName);
        });
    });

    // Development action
    const devBtn = document.getElementById('dev-button');
    devBtn.addEventListener('click', () => {
        startBrainstorming();
    });

    const fixBtn = document.getElementById('fix-machinery-btn');
    fixBtn.addEventListener('click', () => {
        fixMachinery();
    });


    // Modal listeners
    document.getElementById('modal-approve').addEventListener('click', () => {
        approveManagerPlan();
    });
    document.getElementById('modal-decline').addEventListener('click', () => {
        closeManagerModal();
    });
}

function notifyPlayer(message) {
    const area = document.getElementById('notification-area');
    if (!area) return;

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerText = message;
    area.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 5000);
}

function fixMachinery() {
    if (gameState.machineryHealth >= 100) return;

    gameState.machineryHealth = 100;
    gameState.reputation += 1;
    document.getElementById('game-status').innerText = "Machinery fixed and optimized.";
    notifyPlayer("Machinery maintenance complete!");
    updateUI();
}

function switchTab(tabName) {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // Toggle content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.style.display = 'none';
        content.classList.remove('active');
    });

    const activeTab = document.getElementById(`${tabName}-tab`);
    if (activeTab) {
        activeTab.style.display = 'block';
        setTimeout(() => activeTab.classList.add('active'), 10);

        if (tabName === 'stock') {
            renderStocks();
            renderPortfolio();
        }
    }

    gameState.ui.currentTab = tabName;
}

function hireEmployee(role, salary) {
    if (gameState.capital < salary) {
        alert("Not enough capital for starting costs!");
        return;
    }

    gameState.employees.push({ role, salary });
    gameState.capital -= salary / 2;
    gameState.reputation += 5;

    document.getElementById('game-status').innerText = `Hired a new ${role}!`;
    updateUI();
    renderTeam();
}

function renderTeam() {
    const list = document.getElementById('team-list');
    if (gameState.employees.length === 0) {
        list.innerHTML = '<li class="text-dim">No employees yet.</li>';
        return;
    }

    list.innerHTML = gameState.employees.map(emp => `
        <li class="metric" style="border-bottom: 1px solid var(--glass-border); padding: 8px 0;">
            <span>${emp.role}</span>
            <span class="negative">-$${emp.salary.toLocaleString()}</span>
        </li>
    `).join('');
}

function startBrainstorming() {
    const hasManager = gameState.employees.some(e => e.role === 'Manager');
    if (!hasManager) {
        alert("You need to hire a Manager to oversee new projects!");
        return;
    }

    if (gameState.ui.devProgress > 0) return;

    let progress = 0;
    const interval = setInterval(() => {
        progress += 2;
        gameState.ui.devProgress = progress;
        document.getElementById('dev-progress').style.width = `${progress}%`;

        if (progress >= 100) {
            clearInterval(interval);
            gameState.ui.devProgress = 0;
            document.getElementById('dev-progress').style.width = `0%`;
            finishBrainstorming();
        }
    }, 50);
}

function finishBrainstorming() {
    const ideas = ["Toy Car", "Toy Boat", "Toy Train", "Toy Vacuum", "Toy Robot", "Stuffed Animal", "Magic Set"];
    const idea = ideas[Math.floor(Math.random() * ideas.length)];

    const product = {
        name: idea,
        stock: 0,
        quality: gameState.employees.length * 10 + 50
    };

    gameState.products.push(product);
    gameState.reputation += 2;
    document.getElementById('game-status').innerText = `Designed: ${product.name}! Makers will start production.`;

    updateUI();
    renderProducts();
}

function renderProducts() {
    const list = document.getElementById('project-list');
    if (gameState.products.length === 0) {
        list.innerHTML = '<p class="text-dim">Develop designs to start production.</p>';
        return;
    }

    list.innerHTML = gameState.products.map(p => `
        <div class="metric clickable-row" onclick="openShippingModal('${p.name}')" style="border-bottom: 1px solid var(--glass-border); padding: 12px 0; cursor: pointer; transition: background 0.2s;">
            <div style="display:flex; flex-direction:column">
                <span style="font-weight:600">${p.name} <span class="accent">🚢</span></span>
                <span class="text-dim" style="font-size:11px">Quality: ${p.quality}%</span>
            </div>
            <span class="text-main">${p.stock} in stock</span>
        </div>
    `).join('');

    renderInventory();
}

function openShippingModal(productName) {
    const product = gameState.products.find(p => p.name === productName);
    if (!product) return;

    gameState.selectedProduct = product;
    document.getElementById('ship-product-title').innerText = `Ship ${product.name}`;
    document.getElementById('ship-product-stock').innerText = `Current Stock: ${product.stock} Units`;

    renderShippingCountries();
    document.getElementById('shipping-modal').style.display = 'flex';
}

function renderShippingCountries() {
    const list = document.getElementById('ship-country-list');
    list.innerHTML = gameState.countries.map(c => {
        // Generate a random order requirement for this view
        const req = Math.floor(Math.random() * 40) + 10;
        const canShip = gameState.selectedProduct.stock >= req;

        return `
            <div class="country-btn ${canShip ? '' : 'disabled'}" 
                 onclick="${canShip ? `executeProductShip('${c.name}', ${req})` : ''}"
                 style="opacity: ${canShip ? 1 : 0.5}; cursor: ${canShip ? 'pointer' : 'not-allowed'}">
                <div style="display:flex; flex-direction:column">
                    <span>${c.emoji} ${c.name}</span>
                    <span class="text-dim" style="font-size:10px">Requires: ${req} Units</span>
                </div>
                <span class="accent">${c.multi}x Profit</span>
            </div>
        `;
    }).join('');
}

function executeProductShip(countryName, req) {
    const product = gameState.selectedProduct;
    const country = gameState.countries.find(c => c.name === countryName);

    if (product.stock < req) return;

    const profit = req * 150 * country.multi * (product.quality / 100);
    product.stock -= req;
    gameState.capital += profit;
    gameState.reputation += 3;

    notifyPlayer(`SHIPPED: ${req} ${product.name} to ${country.name}. Earned ${formatCurrency(profit)}!`);

    closeShippingModal();
    updateUI();
    renderProducts();
}

function closeShippingModal() {
    gameState.selectedProduct = null;
    document.getElementById('shipping-modal').style.display = 'none';
}

function renderInventory() {
    const list = document.getElementById('inventory-list');
    if (!list) return;

    if (gameState.products.length === 0) {
        list.innerHTML = '<p class="text-dim">Makers will produce stock for active designs.</p>';
        return;
    }

    list.innerHTML = gameState.products.map(p => `
        <div class="metric" style="border-bottom: 1px solid var(--glass-border); padding: 12px 0;">
            <span>${p.name}</span>
            <span class="positive">${p.stock} Units</span>
        </div>
    `).join('');
}

// Old shipping systems removed for product-first workflow

function showManagerSuggestion() {
    const ideas = ["RC Helicopter", "Smart Doll", "Eco-Blocks", "Retro Gameboy", "Solar Racing Car"];
    const suggestion = ideas[Math.floor(Math.random() * ideas.length)];
    gameState.suggestedDesign = suggestion;

    document.getElementById('modal-desc').innerText = `Your manager suggests a new project: "${suggestion}". Should we add it to our design catalog?`;
    document.getElementById('manager-modal').style.display = 'flex';
}

function approveManagerPlan() {
    if (gameState.suggestedDesign) {
        const product = {
            name: gameState.suggestedDesign,
            stock: 0,
            quality: 75
        };
        gameState.products.push(product);
        notifyPlayer(`MANAGER SUCCESS: ${product.name} design approved!`);
        renderProducts();
    }
    closeManagerModal();
}

function closeManagerModal() {
    gameState.suggestedDesign = null;
    document.getElementById('manager-modal').style.display = 'none';
}

function updateStocks() {
    gameState.stocks.forEach(stock => {
        const volatility = 0.02; // 2% max swing
        const drift = 0.001; // Slight upward drift
        const changePercent = (Math.random() - 0.5 + drift) * volatility;
        const changeAmount = stock.price * changePercent;

        stock.price += changeAmount;
        stock.change = changePercent * 100;

        if (stock.price < 1) stock.price = 1;
    });

    if (gameState.ui.currentTab === 'stock') {
        renderStocks();
        renderPortfolio();
    }
}

function renderStocks() {
    const list = document.getElementById('market-list');
    if (!list) return;

    list.innerHTML = gameState.stocks.map(s => `
        <div class="stock-row">
            <div class="stock-info">
                <span class="stock-symbol">${s.symbol}</span>
                <span class="stock-name">${s.name}</span>
            </div>
            <div class="stock-price">${formatCurrency(s.price)}</div>
            <div class="stock-change ${s.change >= 0 ? 'positive' : 'negative'}">
                ${s.change >= 0 ? '+' : ''}${s.change.toFixed(2)}%
            </div>
            <div class="stock-actions">
                <button class="action-btn btn-sm btn-buy" onclick="tradeStock('${s.symbol}', 1)">Buy</button>
                <button class="action-btn btn-sm btn-buy" onclick="tradeStock('${s.symbol}', 10)">x10</button>
                <button class="action-btn btn-sm btn-sell" onclick="tradeStock('${s.symbol}', -1)">Sell</button>
            </div>
        </div>
    `).join('');
}

function tradeStock(symbol, amount) {
    const stock = gameState.stocks.find(s => s.symbol === symbol);
    if (!stock) return;

    if (amount > 0) {
        // Buy
        const cost = stock.price * amount;
        if (gameState.capital < cost) {
            notifyPlayer("NOT ENOUGH CAPITAL!");
            return;
        }

        gameState.capital -= cost;
        if (!gameState.portfolio[symbol]) {
            gameState.portfolio[symbol] = { shares: 0, avgPrice: 0 };
        }

        const p = gameState.portfolio[symbol];
        const totalCost = (p.shares * p.avgPrice) + cost;
        p.shares += amount;
        p.avgPrice = totalCost / p.shares;

        notifyPlayer(`BOUGHT: ${amount} shares of ${symbol}`);
    } else {
        // Sell
        const sellAmount = Math.abs(amount);
        const p = gameState.portfolio[symbol];
        if (!p || p.shares < sellAmount) {
            notifyPlayer("NOT ENOUGH SHARES!");
            return;
        }

        const revenue = stock.price * sellAmount;
        gameState.capital += revenue;
        p.shares -= sellAmount;

        if (p.shares === 0) delete gameState.portfolio[symbol];

        notifyPlayer(`SOLD: ${sellAmount} shares of ${symbol}`);
    }

    updateUI();
    renderStocks();
    renderPortfolio();
}

function renderPortfolio() {
    const list = document.getElementById('portfolio-list');
    if (!list) return;

    const symbols = Object.keys(gameState.portfolio);
    if (symbols.length === 0) {
        list.innerHTML = '<p class="text-dim">No stocks owned.</p>';
        return;
    }

    list.innerHTML = symbols.map(sym => {
        const p = gameState.portfolio[sym];
        const s = gameState.stocks.find(st => st.symbol === sym);
        const currentValue = p.shares * s.price;
        const profit = currentValue - (p.shares * p.avgPrice);

        return `
            <div class="metric" style="border-bottom: 1px solid var(--glass-border); padding: 10px 0;">
                <div style="display:flex; flex-direction:column">
                    <span style="font-weight:600">${sym} (${p.shares})</span>
                    <span class="text-dim" style="font-size:10px">Avg: ${formatCurrency(p.avgPrice)}</span>
                </div>
                <div style="display:flex; flex-direction:column; align-items:flex-end">
                    <span>${formatCurrency(currentValue)}</span>
                    <span class="${profit >= 0 ? 'positive' : 'negative'}" style="font-size:10px">
                        ${profit >= 0 ? '+' : ''}${formatCurrency(profit)}
                    </span>
                </div>
            </div>
        `;
    }).join('');
}

function gameLoop() {
    setInterval(() => {
        updateStats();
        updateStocks(); // New stock update 

        if (gameState.initialized) {
            // Production Logic - Scaled with Makers
            const makers = gameState.employees.filter(e => e.role === 'Makers').length;
            if (makers > 0 && gameState.products.length > 0) {
                gameState.productionTimer--;
                if (gameState.productionTimer <= 0) {
                    gameState.productionTimer = 5;
                    // Scale: produce 2 items per Maker hired
                    const producedCount = makers * 2;
                    const pIndex = Math.floor(Math.random() * gameState.products.length);
                    gameState.products[pIndex].stock += producedCount;
                    renderProducts();
                }
            }

            // Manager Logic
            const hasManager = gameState.employees.some(e => e.role === 'Manager');
            if (hasManager) {
                gameState.managerTimer--;
                if (gameState.managerTimer <= 0) {
                    gameState.managerTimer = Math.floor(Math.random() * 60) + 45; // 45-105s
                    showManagerSuggestion();
                }
            }

            // Machinery degradation
            const hasMaint = gameState.employees.some(e => e.role === 'Machinery Maintenance');
            const degRate = hasMaint ? 0.05 : 0.2; // Slower degradation if hired
            gameState.machineryHealth = Math.max(0, gameState.machineryHealth - degRate);

            if (gameState.machineryHealth < 30 && Math.random() < 0.05) {
                notifyPlayer("WARNING: Machinery needs urgent repair!");
            }

            // Item Development Timer
            const hasDevs = gameState.employees.some(e => e.role === 'Item Developers');
            if (hasDevs) {
                gameState.itemDevTimer--;
                if (gameState.itemDevTimer <= 0) {
                    gameState.itemDevTimer = 300;
                    autoCreateItem();
                }
            }
        }

        updateUI();
    }, 1000);

    setInterval(() => {
        progressTime();
    }, 10000);
}

function autoCreateItem() {
    const ideas = ["Toy Car", "Toy Boat", "Toy Train", "Toy Vacuum", "Toy Robot"];
    const idea = ideas[Math.floor(Math.random() * ideas.length)] + " (Pro)";

    const product = {
        name: idea,
        stock: 0,
        quality: gameState.employees.some(e => e.role === 'Item Developers') ? 85 : 60
    };

    gameState.products.push(product);
    gameState.reputation += 5;
    notifyPlayer(`NEW DESIGN: ${product.name} ready for production!`);
    renderProducts();
}

function progressTime() {
    gameState.date.month++;
    if (gameState.date.month >= 12) {
        gameState.date.month = 0;
        gameState.date.year++;
    }
    updateUI();
}

function updateStats() {
    const burn = (gameState.employees.reduce((acc, e) => acc + e.salary, 0)) + 500;

    // Passive revenue removed. Capital only increases via Shipping.
    const netProfit = (0 - burn) / 10;

    // Money doesn't decrease per user request
    if (netProfit > 0) {
        gameState.capital += netProfit;
    }
}

function formatCurrency(val) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);
}

function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function updateUI() {
    document.getElementById('capital').innerText = formatCurrency(gameState.capital);
    document.getElementById('reputation').innerText = gameState.reputation;
    document.getElementById('company-name').innerText = gameState.companyName;
    document.getElementById('game-date').innerText = `${MONTHS[gameState.date.month]}, Year ${gameState.date.year}`;

    const baseRevenue = gameState.products.reduce((acc, p) => acc + p.revenue, 0);
    const burn = (gameState.employees.reduce((acc, e) => acc + e.salary, 0)) + 500;

    document.getElementById('revenue').innerText = `+${formatCurrency(baseRevenue)}`;
    document.getElementById('burn-rate').innerText = `-${formatCurrency(burn)}`;

    // Machinery UI
    const mHealth = Math.floor(gameState.machineryHealth);
    document.getElementById('machinery-health').innerText = `${mHealth}%`;
    const mBar = document.getElementById('machinery-bar');
    mBar.style.width = `${mHealth}%`;

    const fixBtn = document.getElementById('fix-machinery-btn');
    const hasMaint = gameState.employees.some(e => e.role === 'Machinery Maintenance');

    if (hasMaint) {
        fixBtn.disabled = false;
        fixBtn.style.background = 'var(--accent)';
        document.getElementById('maint-notice').innerText = "Maintenance staff ready.";
    } else {
        fixBtn.disabled = true;
        fixBtn.style.background = 'var(--text-dim)';
        document.getElementById('maint-notice').innerText = "Requires Machinery Maintenance staff.";
    }

    if (mHealth < 30) mBar.style.background = 'var(--negative)';
    else if (mHealth < 70) mBar.style.background = '#f59e0b';
    else mBar.style.background = 'var(--positive)';

    // Timer UI
    const timerElem = document.getElementById('item-dev-timer');
    const hasDevs = gameState.employees.some(e => e.role === 'Item Developers');
    if (hasDevs) {
        timerElem.innerText = `Next Auto-Item: ${formatTime(gameState.itemDevTimer)}`;
    } else {
        timerElem.innerText = "Hire Item Developers for auto-items.";
    }
}

window.onload = init;
