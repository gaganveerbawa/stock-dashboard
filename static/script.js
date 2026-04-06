// Global variables
let currentStock = null;
let comparisonStocks = [];
let stockChart = null;
let comparisonChart = null;
let currentTimePeriod = 30;
let allCompanies = [];
let comparisonMode = false;
let currentChartType = 'line';  // Add missing chart type variable

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    console.log('Dashboard initializing...');
    loadCompanies();
    loadMarketOverview();
    setupEventListeners();
});

// Setup event listeners
function setupEventListeners() {
    // Search functionality
    document.getElementById('searchInput').addEventListener('input', filterCompanies);
    
    // Time period buttons for single stock
    document.querySelectorAll('.time-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const days = parseInt(this.dataset.days);
            changeTimePeriod(days);
        });
    });
    
    // Time period buttons for comparison
    document.querySelectorAll('.comparison-time-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const days = parseInt(this.dataset.days);
            changeComparisonTimePeriod(days);
        });
    });
}

// Load companies
async function loadCompanies() {
    try {
        console.log('Loading companies...');
        const response = await fetch('/companies');
        const companies = await response.json();
        allCompanies = companies;
        
        console.log(`Loaded ${companies.length} companies`);
        displayCompanies(companies);
        
    } catch (error) {
        console.error('Error loading companies:', error);
        document.getElementById('companiesList').innerHTML = '<p class="text-danger p-3">Error loading companies</p>';
    }
}

// Display companies in sidebar
function displayCompanies(companies) {
    const container = document.getElementById('companiesList');
    
    if (companies.length === 0) {
        container.innerHTML = '<p class="text-muted p-3">No companies found</p>';
        return;
    }
    
    container.innerHTML = companies.map(company => `
        <div class="company-item" onclick="selectCompany('${company.symbol}')" data-symbol="${company.symbol}">
            <div class="d-flex justify-content-between align-items-start">
                <div>
                    <h6 class="mb-1">${company.symbol}</h6>
                    <small class="text-muted">${company.name}</small>
                </div>
                <span class="badge bg-secondary">${company.sector}</span>
            </div>
        </div>
    `).join('');
}

// Filter companies based on search
function filterCompanies() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    
    const filteredCompanies = allCompanies.filter(company => 
        company.symbol.toLowerCase().includes(searchTerm) ||
        company.name.toLowerCase().includes(searchTerm) ||
        company.sector.toLowerCase().includes(searchTerm)
    );
    
    displayCompanies(filteredCompanies);
}

// Select a company
async function selectCompany(symbol) {
    try {
        console.log(`Selecting company: ${symbol}`);
        
        // Update active state
        document.querySelectorAll('.company-item').forEach(item => {
            item.classList.remove('active');
        });
        const targetElement = document.querySelector(`[data-symbol="${symbol}"]`);
        if (targetElement) {
            targetElement.classList.add('active');
        } else {
            console.error('Target element not found for symbol:', symbol);
        }
        
        // Only handle single stock mode (comparison mode uses dropdowns)
        if (!comparisonMode) {
            await showSingleStock(symbol);
        }
        
    } catch (error) {
        console.error('Error selecting company:', error);
        alert('Error loading stock data');
    }
}

// Show single stock view
async function showSingleStock(symbol) {
    try {
        console.log(`Loading single stock: ${symbol}`);
        
        // Set current stock
        currentStock = symbol;
        
        // Hide other views
        const welcomeScreen = document.getElementById('welcomeScreen');
        const comparisonView = document.getElementById('comparisonView');
        const stockDetails = document.getElementById('stockDetails');
        
        if (welcomeScreen) welcomeScreen.style.display = 'none';
        if (comparisonView) comparisonView.style.display = 'none';
        if (stockDetails) {
            stockDetails.style.display = 'block';
            console.log('Stock details section shown');
        } else {
            console.error('Stock details section not found');
            return;
        }
        
        // Show loading
        showLoading('stockDetails');
        
        // Load data
        const [stockData, summary] = await Promise.all([
            fetchStockData(symbol, currentTimePeriod),
            fetchStockSummary(symbol)
        ]);
        
        console.log(`Loaded ${stockData.length} data points for ${symbol}`);
        
        // Update UI
        displayStockInfo(summary);
        displayStockChart(stockData, symbol);
        
        // Hide loading
        hideLoading('stockDetails');
        
    } catch (error) {
        console.error('Error showing single stock:', error);
        alert('Error loading stock data');
    }
}

// Fetch stock data
async function fetchStockData(symbol, days) {
    const response = await fetch(`/data/${symbol}?days=${days}`);
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.json();
}

// Fetch stock summary
async function fetchStockSummary(symbol) {
    const response = await fetch(`/summary/${symbol}`);
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.json();
}

// Display stock information
async function displayStockInfo(summary) {
    // Update stock info card
    const stockName = document.getElementById('stockName');
    const stockSymbol = document.getElementById('stockSymbol');
    const currentPrice = document.getElementById('currentPrice');
    const priceChange = document.getElementById('priceChange');
    
    if (stockName) stockName.textContent = summary.name || summary.symbol;
    if (stockSymbol) stockSymbol.textContent = summary.symbol;
    
    // All stocks are Indian, use ₹
    const currencySymbol = '₹';
    
    if (currentPrice) currentPrice.textContent = `${currencySymbol}${summary.current_price.toFixed(2)}`;
    
    const changeValue = summary.day_change;
    const changePercent = summary.day_change_percent;
    const changeClass = changeValue >= 0 ? 'gainer' : 'loser';
    
    if (priceChange) {
        priceChange.innerHTML = `<span class="${changeClass}">${changeValue >= 0 ? '+' : ''}${currencySymbol}${changeValue.toFixed(2)} (${changePercent >= 0 ? '+' : ''}${changePercent.toFixed(2)}%)</span>`;
    }
    
    // Update additional info if elements exist
    const week52High = document.getElementById('week52High');
    const week52Low = document.getElementById('week52Low');
    const avgVolume = document.getElementById('avgVolume');
    const volatility = document.getElementById('volatility');
    
    if (week52High) week52High.textContent = `${currencySymbol}${summary.week_52_high.toFixed(2)}`;
    if (week52Low) week52Low.textContent = `${currencySymbol}${summary.week_52_low.toFixed(2)}`;
    if (avgVolume) avgVolume.textContent = summary.volume_avg ? summary.volume_avg.toLocaleString() : 'N/A';
    if (volatility) volatility.textContent = summary.volatility ? summary.volatility.toFixed(2) : 'N/A';
}

// Display stock chart
function displayStockChart(stockData, symbol) {
    const canvas = document.getElementById('stockChart');
    if (!canvas) {
        console.error('Chart canvas not found');
        return;
    }
    
    // All stocks are Indian, use ₹
    const currencySymbol = '₹';
    
    // Prepare data
    const labels = stockData.map(item => new Date(item.date).toLocaleDateString());
    const prices = stockData.map(item => item.close_price);
    const ma7 = stockData.map(item => item.ma7);
    
    // Destroy existing chart
    if (stockChart) {
        stockChart.destroy();
    }
    
    // Create new chart based on type
    if (currentChartType === 'line') {
        stockChart = new Chart(canvas, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: `${symbol} Price`,
                    data: prices,
                    borderColor: 'rgb(75, 192, 192)',
                    backgroundColor: 'rgba(75, 192, 192, 0.1)',
                    tension: 0.1
                }, {
                    label: '7-day MA',
                    data: ma7,
                    borderColor: 'rgb(255, 99, 132)',
                    backgroundColor: 'rgba(255, 99, 132, 0.1)',
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top'
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false,
                        callbacks: {
                            label: function(context) {
                                return `${context.dataset.label}: ${currencySymbol}${context.parsed.y.toFixed(2)}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        display: true,
                        title: {
                            display: true,
                            text: 'Date'
                        }
                    },
                    y: {
                        display: true,
                        title: {
                            display: true,
                            text: `Price (${currencySymbol})`
                        },
                        ticks: {
                            callback: function(value) {
                                return `${currencySymbol}${value.toFixed(0)}`;
                            }
                        }
                    }
                }
            }
        });
    }
    console.log('Chart created successfully with data sorted from oldest to newest');
}

// Toggle comparison mode
function toggleComparison() {
    comparisonMode = !comparisonMode;
    comparisonStocks = [];
    currentStock = null;
    
    // Clear active states
    document.querySelectorAll('.company-item').forEach(item => {
        item.classList.remove('active');
    });
    
    if (comparisonMode) {
        // Enter comparison mode
        console.log('Entering comparison mode');
        document.getElementById('welcomeScreen').style.display = 'none';
        document.getElementById('stockDetails').style.display = 'none';
        document.getElementById('comparisonView').style.display = 'block';
        
        // Populate dropdowns
        populateComparisonDropdowns();
    } else {
        // Exit comparison mode
        console.log('Exiting comparison mode');
        document.getElementById('welcomeScreen').style.display = 'block';
        document.getElementById('stockDetails').style.display = 'none';
        document.getElementById('comparisonView').style.display = 'none';
    }
}

// Populate comparison dropdowns
function populateComparisonDropdowns() {
    const stock1Select = document.getElementById('stock1Select');
    const stock2Select = document.getElementById('stock2Select');
    
    if (!stock1Select || !stock2Select) return;
    
    // Clear existing options
    stock1Select.innerHTML = '<option value="">Select first stock...</option>';
    stock2Select.innerHTML = '<option value="">Select second stock...</option>';
    
    // Add companies to dropdowns
    allCompanies.forEach(company => {
        const option1 = new Option(`${company.symbol} - ${company.name}`, company.symbol);
        const option2 = new Option(`${company.symbol} - ${company.name}`, company.symbol);
        stock1Select.add(option1);
        stock2Select.add(option2);
    });
    
    console.log('Comparison dropdowns populated');
}

// Run comparison from dropdowns
async function runComparison() {
    const stock1 = document.getElementById('stock1Select').value;
    const stock2 = document.getElementById('stock2Select').value;
    
    if (!stock1 || !stock2) {
        alert('Please select both stocks to compare');
        return;
    }
    
    if (stock1 === stock2) {
        alert('Please select different stocks');
        return;
    }
    
    try {
        console.log(`Running comparison: ${stock1} vs ${stock2}`);
        
        // Set comparison stocks
        comparisonStocks = [stock1, stock2];
        
        // Show loading
        showLoading('comparisonResults');
        
        // Load comparison data
        const response = await fetch(`/compare?symbol1=${stock1}&symbol2=${stock2}&days=${currentTimePeriod}`);
        const comparisonData = await response.json();
        
        console.log('Comparison data loaded:', comparisonData);
        
        // Update UI
        displayComparisonInfo(comparisonData);
        displayComparisonChart(comparisonData);
        
        // Hide loading
        hideLoading('comparisonResults');
        
    } catch (error) {
        console.error('Error running comparison:', error);
        alert('Error loading comparison data');
    }
}

// Display comparison info
function displayComparisonInfo(data) {
    const comparisonResultsElement = document.getElementById('comparisonResults');
    if (!comparisonResultsElement) {
        console.error('Comparison results element not found');
        return;
    }
    
    const perf = data.performance_comparison;
    const winnerClass = perf.symbol1_return > perf.symbol2_return ? 'gainer' : 'loser';
    
    comparisonResultsElement.innerHTML = `
        <div class="row">
            <div class="col-md-4">
                <h6>${data.symbol1}</h6>
                <p class="${perf.symbol1_return >= 0 ? 'gainer' : 'loser'} mb-0">
                    ${perf.symbol1_return >= 0 ? '+' : ''}${perf.symbol1_return.toFixed(2)}%
                </p>
            </div>
            <div class="col-md-4">
                <h6>${data.symbol2}</h6>
                <p class="${perf.symbol2_return >= 0 ? 'gainer' : 'loser'} mb-0">
                    ${perf.symbol2_return >= 0 ? '+' : ''}${perf.symbol2_return.toFixed(2)}%
                </p>
            </div>
            <div class="col-md-4">
                <h6>Winner</h6>
                <p class="${winnerClass} mb-0 fw-bold">${perf.winner}</p>
            </div>
        </div>
        <div class="row mt-3">
            <div class="col-12">
                <small class="text-muted">
                    Correlation: ${data.correlation.toFixed(3)} | 
                    Period: ${currentTimePeriod} days
                </small>
            </div>
        </div>
    `;
    
    console.log('Comparison info displayed');
}

// Display comparison chart
function displayComparisonChart(data) {
    const ctx = document.getElementById('comparisonChart').getContext('2d');
    
    // Destroy existing chart
    if (comparisonChart) {
        comparisonChart.destroy();
    }
    
    // Sort data by date (ascending) so oldest is on left, newest on right
    const sortedData1 = data.symbol1_data.sort((a, b) => new Date(a.date) - new Date(b.date));
    const sortedData2 = data.symbol2_data.sort((a, b) => new Date(a.date) - new Date(b.date));
    
    // Create comparison chart
    comparisonChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: sortedData1.map(item => new Date(item.date).toLocaleDateString()),
            datasets: [{
                label: data.symbol1,
                data: sortedData1.map(item => item.close_price),
                borderColor: 'rgb(75, 192, 192)',
                backgroundColor: 'rgba(75, 192, 192, 0.1)',
                tension: 0.1
            }, {
                label: data.symbol2,
                data: sortedData2.map(item => item.close_price),
                borderColor: 'rgb(255, 99, 132)',
                backgroundColor: 'rgba(255, 99, 132, 0.1)',
                tension: 0.1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                }
            },
            scales: {
                x: {
                    reverse: false, // Ensure oldest is on left, newest on right
                    ticks: {
                        maxRotation: 45,
                        minRotation: 45
                    }
                },
                y: {
                    beginAtZero: false,
                    ticks: {
                        callback: function(value) {
                            return '₹' + value.toFixed(0);
                        }
                    }
                }
            }
        }
    });
    
    console.log('Comparison chart created successfully with data sorted from oldest to newest');
}

// Change time period
function changeTimePeriod(days) {
    currentTimePeriod = days;
    
    // Update button states
    document.querySelectorAll('.time-btn').forEach(btn => {
        if (parseInt(btn.dataset.days) === days) {
            btn.classList.remove('btn-outline-primary');
            btn.classList.add('btn-primary');
        } else {
            btn.classList.remove('btn-primary');
            btn.classList.add('btn-outline-primary');
        }
    });
    
    console.log(`Time period changed to ${days} days`);
    
    // Reload current view
    if (currentStock) {
        console.log(`Reloading data for ${currentStock} with ${days} days`);
        showSingleStock(currentStock);
    } else if (comparisonStocks.length === 2) {
        console.log(`Reloading comparison with ${days} days`);
        showComparison();
    }
}

// Change comparison time period
function changeComparisonTimePeriod(days) {
    currentTimePeriod = days;
    
    // Update button states
    document.querySelectorAll('.comparison-time-btn').forEach(btn => {
        if (parseInt(btn.dataset.days) === days) {
            btn.classList.remove('btn-outline-primary');
            btn.classList.add('btn-primary');
        } else {
            btn.classList.remove('btn-primary');
            btn.classList.add('btn-outline-primary');
        }
    });
    
    console.log(`Comparison time period changed to ${days} days`);
    
    // Reload comparison if we have 2 stocks
    if (comparisonStocks.length === 2) {
        console.log(`Reloading comparison with ${days} days`);
        runComparison();
    }
}

// Clear comparison
function clearComparison() {
    comparisonStocks = [];
    currentStock = null;
    comparisonMode = false;
    
    // Reset views
    document.getElementById('welcomeScreen').style.display = 'block';
    document.getElementById('stockDetails').style.display = 'none';
    document.getElementById('comparisonView').style.display = 'none';
    
    // Clear active states
    document.querySelectorAll('.company-item').forEach(item => {
        item.classList.remove('active');
    });
    
    console.log('Comparison cleared');
}

// Load market overview
async function loadMarketOverview() {
    try {
        const response = await fetch('/market-overview');
        const data = await response.json();
        
        // Update data date
        if (data.data_date) {
            const date = new Date(data.data_date);
            const dataDateElement = document.getElementById('dataDate');
            if (dataDateElement) {
                dataDateElement.textContent = `Last Data: ${date.toLocaleDateString()}`;
            }
        }
        
        // Display market overview
        const container = document.getElementById('marketOverview');
        if (!container) {
            console.error('Market overview container not found');
            return;
        }
        
        container.innerHTML = `
            <div class="mb-3">
                <h6 class="text-success">Top Gainers</h6>
                ${data.top_gainers.slice(0, 3).map(stock => `
                    <div class="d-flex justify-content-between mb-1">
                        <small>${stock.symbol}</small>
                        <small class="gainer">+${stock.change.toFixed(2)}%</small>
                    </div>
                `).join('')}
            </div>
            <div>
                <h6 class="text-danger">Top Losers</h6>
                ${data.top_losers.slice(0, 3).map(stock => `
                    <div class="d-flex justify-content-between mb-1">
                        <small>${stock.symbol}</small>
                        <small class="loser">${stock.change.toFixed(2)}%</small>
                    </div>
                `).join('')}
            </div>
        `;
        
    } catch (error) {
        console.error('Error loading market overview:', error);
        document.getElementById('marketOverview').innerHTML = '<p class="text-danger small">Error loading market data</p>';
    }
}

// Utility functions
function formatNumber(num) {
    if (num >= 1000000000) {
        return (num / 1000000000).toFixed(1) + 'B';
    } else if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
}

function showLoading(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.style.opacity = '0.5';
        element.style.pointerEvents = 'none';
    }
}

function hideLoading(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.style.opacity = '1';
        element.style.pointerEvents = 'auto';
    }
}

// Global functions for HTML onclick handlers
window.selectCompany = selectCompany;
window.changeTimePeriod = changeTimePeriod;
window.clearComparison = clearComparison;
window.toggleComparison = toggleComparison;
window.runComparison = runComparison;
