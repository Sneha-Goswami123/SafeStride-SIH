document.addEventListener('DOMContentLoaded', function() {
    // --- ThingSpeak Configuration ---
    // IMPORTANT: Your Channel ID and Read API Key
    const channelID = '3072708';
    const readAPIKey = 'S41L593KS11G94G0'; // Add your Read API Key if your channel is private
    const resultsCount = 50; // How many recent data points to fetch for the chart
    const thingSpeakURL = `https://api.thingspeak.com/channels/${channelID}/feeds.json?api_key=${readAPIKey}&results=${resultsCount}`;
    
    let sensorChart = null; // This will hold the chart instance

    /**
     * Fetches the latest data from ThingSpeak and updates both the
     * summary cards and the main chart.
     */
    async function updateDashboard() {
        try {
            const response = await fetch(thingSpeakURL);
            if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
            
            const data = await response.json();
            const feeds = data.feeds;

            if (feeds.length > 0) {
                // --- 1. Update the Summary Cards ---
                updateSummaryCards(feeds);

                // --- 2. Update the Chart ---
                updateChartData(feeds);
            }

        } catch (error) {
            console.error("Could not fetch data from ThingSpeak:", error);
        }
    }

    /**
     * Updates the summary cards with the single most recent data entry.
     * @param {Array} feeds - The array of data feeds from ThingSpeak.
     */
    function updateSummaryCards(feeds) {
        // Get the very last entry from the feeds array
        const latestFeed = feeds[feeds.length - 1];

        // Select the span elements inside the cards
        const angleCardValue = document.querySelector('.card-angle .card-content span');
        const tempCardValue = document.querySelector('.card-temp .card-content span');
        // You can also add the stress card if you have a field for it
        // const stressCardValue = document.querySelector('.card-stress .card-content span');

        if (latestFeed) {
            // Update angle card (assumes angle is in field1)
            if (angleCardValue && latestFeed.field1) {
                angleCardValue.textContent = `${parseFloat(latestFeed.field1).toFixed(1)}°`;
            }
            // Update temperature card (assumes temp is in field3)
            if (tempCardValue && latestFeed.field3) {
                tempCardValue.textContent = `${parseFloat(latestFeed.field3).toFixed(1)}°C`;
            }
            // Update stress card (example, assumes stress is in field2)
            // if (stressCardValue && latestFeed.field2) {
            //     stressCardValue.textContent = parseFloat(latestFeed.field2).toFixed(0);
            // }
        }
    }

    /**
     * Prepares data and redraws the entire chart.
     * @param {Array} feeds - The array of data feeds from ThingSpeak.
     */
    function updateChartData(feeds) {
        const chartData = {
            labels: feeds.map(feed => new Date(feed.created_at).toLocaleTimeString()),
            datasets: [
                {
                    label: 'angle (field1)',
                    data: feeds.map(feed => feed.field1),
                    borderColor: '#5a8dee',
                    tension: 0.4, borderWidth: 3, pointRadius: 2
                },
                {
                    label: 'stress (field2)',
                    data: feeds.map(feed => feed.field2), // Assumes stress is in field2
                    borderColor: '#ff9f43',
                    tension: 0.4, borderWidth: 3, pointRadius: 2
                },
                {
                    label: 'temp (field3)',
                    data: feeds.map(feed => feed.field3),
                    borderColor: '#28c76f',
                    tension: 0.4, borderWidth: 3, pointRadius: 2
                }
            ]
        };
        drawChart(chartData);
    }

    /**
     * (Re)draws the chart on the canvas.
     * @param {object} chartData - The data object for Chart.js.
     */
    function drawChart(chartData) {
        const ctx = document.getElementById('sensorChart').getContext('2d');
        if (sensorChart) {
            sensorChart.destroy(); // Destroy the old chart instance before drawing a new one
        }
        sensorChart = new Chart(ctx, {
            type: 'line',
            data: chartData,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom' }},
                scales: { y: { beginAtZero: false } }
            }
        });
    }

    // --- Start Live Updates ---
    updateDashboard(); // Initial call to load data immediately
    setInterval(updateDashboard, 15000); // Refresh the data every 15 seconds
});