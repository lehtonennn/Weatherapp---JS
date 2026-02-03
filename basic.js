const apiKey = 'XXX'
const visualCrossingApiKey = "XXX

const getWeatherBtn = document.getElementById('getWeatherBtn');
const cityInput = document.getElementById('cityInput');
const weatherDiv = document.getElementById('weather');
const getLocationBtn = document.getElementById('getLocationWeatherBtn');

let selectedUnit = 'metric';
const unitDropdownBtn = document.getElementById('unitDropdownBtn');
const unitItems = document.querySelectorAll('.dropdown-item');

getWeatherBtn.addEventListener('click', getWeather);
cityInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') getWeather(); });
if (getLocationBtn) getLocationBtn.addEventListener('click', getWeatherByLocation);

unitItems.forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        selectedUnit = item.dataset.unit;
        unitDropdownBtn.textContent = item.textContent;
        if (cityInput.value.trim()) getWeather();
    });
});

async function getWeather() {
    const city = cityInput.value.trim();
    if (!city) {
        alert('Please enter a city name');
        return;
    }

    weatherDiv.textContent = 'Loading...';
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=${selectedUnit}&appid=${apiKey}`;

    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error('City not found or network error');

        const data = await res.json();
        const name = data.name || city;
        const temp = data.main?.temp ?? 'N/A';
        const desc = data.weather?.[0]?.description ?? 'No data';
        const unitSymbol = selectedUnit === 'metric' ? '°C' : '°F';

        weatherDiv.innerHTML = `<h2>Current Weather in ${name}</h2><p>${temp} ${unitSymbol} — ${desc}</p>`;

        const tempNum = parseFloat(temp);
        if (!isNaN(tempNum)) {
            document.body.style.backgroundColor = getTemperatureColor(tempNum);
        }

        const lat = data.coord?.lat;
        const lon = data.coord?.lon;
        if (lat != null && lon != null) {
            const extra = await fetchForecast(lat, lon);
            weatherDiv.insertAdjacentHTML('beforeend', extra);
        }
    } catch (e) {
        weatherDiv.textContent = e.message;
    }
}

function getWeatherByLocation() {
    if (!navigator.geolocation) {
        alert('Geolocation not supported');
        return;
    }

    navigator.geolocation.getCurrentPosition(async (pos) => {
        const { latitude, longitude } = pos.coords;

        const curUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=${selectedUnit}&appid=${apiKey}`;

        try {
            const r = await fetch(curUrl);
            if (!r.ok) throw new Error('Unable to fetch current weather');

            const data = await r.json();
            const temp = data.main?.temp ?? 'N/A';
            const desc = data.weather?.[0]?.description ?? 'No data';
            const unitSymbol = selectedUnit === 'metric' ? '°C' : '°F';

            weatherDiv.innerHTML = `<h2>Current Weather in ${data.name || 'Your location'}</h2><p>${temp} ${unitSymbol} — ${desc}</p>`;

            const tempNum = parseFloat(temp);
            if (!isNaN(tempNum)) {
                document.body.style.backgroundColor = getTemperatureColor(tempNum);
            }

            const extra = await fetchForecast(latitude, longitude);
            weatherDiv.insertAdjacentHTML('beforeend', extra);
        } catch (e) {
            weatherDiv.textContent = e.message;
        }
    }, () => {
        weatherDiv.textContent = 'Could not get location';
    }, { timeout: 10000 });
}

async function fetchForecast(lat, lon) {
    const unitGroup = selectedUnit === 'imperial' ? 'us' : 'metric';
    const unitSymbol = selectedUnit === 'metric' ? '°C' : '°F';
    const url = `https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline/${lat}%2C${lon}?unitGroup=${unitGroup}&key=${visualCrossingApiKey}&contentType=json`;

    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Forecast API error: ${res.status}`);

        const forecastData = await res.json();
        let html = `
            <div class="forecast-container">
                <div class="forecast-section hourly-forecast">
                    <h3>Next 24 Hours</h3>
                    <ul class="forecast-list">
        `;

        const hours = forecastData.days[0]?.hours || [];
        for (let i = 0; i < 24 && i < hours.length; i++) {
            const hour = hours[i];
            let hourLabel;
            if (typeof hour.datetime === 'string' && hour.datetime.includes(':')) {
                hourLabel = hour.datetime.split(':')[0] + ':00';
            } else if (typeof hour.datetime === 'number') {
                hourLabel = String(hour.datetime).padStart(2, '0') + ':00';
            } else {
                hourLabel = String(i).padStart(2, '0') + ':00';
            }
            const temp = Math.round(hour.temp);
            const desc = hour.conditions || '';

            html += `<li class="forecast-item">${hourLabel} — ${temp}${unitSymbol} ${desc}</li>`;
        }
        html += `
                    </ul>
                </div>
                <div class="forecast-section daily-forecast">
                    <h3>Next 7 Days</h3>
                    <ul class="forecast-list">
        `;

        for (let i = 1; i <= 7 && i < forecastData.days.length; i++) {
            const day = forecastData.days[i];
            const date = new Date(day.datetime);
            const dayName = date.toLocaleDateString(undefined, { weekday: 'short' });
            const tempMax = Math.round(day.tempmax);
            const tempMin = Math.round(day.tempmin);
            const desc = day.conditions || '';

            html += `<li class="forecast-item">${dayName} — ${tempMin}${unitSymbol} / ${tempMax}${unitSymbol} ${desc}</li>`;
        }

        html += `
                    </ul>
                </div>
            </div>
        `;

        return html;
    } catch (error) {
        return `<p>Forecast not available: ${error.message}</p>`;
    }
}

function getTemperatureColor(temp) {
    const minTemp = -10;  
    const maxTemp = 35;   

    const clamped = Math.max(minTemp, Math.min(maxTemp, temp));

    const ratio = (clamped - minTemp) / (maxTemp - minTemp);

    const r = Math.round(255 * ratio);
    const g = 100; 
    const b = Math.round(255 * (1 - ratio));

    return `rgb(${r}, ${g}, ${b})`;
}
