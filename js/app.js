'use strict';

const form        = document.getElementById('search-form');
const input       = document.getElementById('city-input');
const status      = document.getElementById('status');
const card        = document.getElementById('weather-card');
const quickCities = document.getElementById('quick-cities');
const refreshBtn  = document.getElementById('refresh-btn');

const cityName    = document.getElementById('city-name');
const cityCountry = document.getElementById('city-country');
const weatherIcon = document.getElementById('weather-icon');
const weatherState= document.getElementById('weather-state');
const tempValue   = document.getElementById('temp-value');
const windSpeed   = document.getElementById('wind-speed');
const windDir     = document.getElementById('wind-dir');
const feelsLike   = document.getElementById('feels-like');
const localTime   = document.getElementById('local-time');
const lastUpdate  = document.getElementById('last-update');

let lastCity = null;

const WEATHER_CODES = {
    1:  { text: 'Mayormente despejado',    theme: 'clear'  },
    0:  { text: 'Cielo despejado',         theme: 'clear'  },
    2:  { text: 'Parcialmente nublado',    theme: 'cloudy' },
    3:  { text: 'Nublado',                 theme: 'cloudy' },
    45: { text: 'Niebla',                  theme: 'fog'    },
    48: { text: 'Niebla con escarcha',     theme: 'fog'    },
    51: { text: 'Llovizna ligera',         theme: 'rain'   },
    53: { text: 'Llovizna moderada',       theme: 'rain'   },
    55: { text: 'Llovizna intensa',        theme: 'rain'   },
    61: { text: 'Lluvia ligera',           theme: 'rain'   },
    63: { text: 'Lluvia moderada',         theme: 'rain'   },
    65: { text: 'Lluvia intensa',          theme: 'rain'   },
    71: { text: 'Nevada ligera',           theme: 'snow'   },
    73: { text: 'Nevada moderada',         theme: 'snow'   },
    75: { text: 'Nevada intensa',          theme: 'snow'   },
    77: { text: 'Granos de nieve',         theme: 'snow'   },
    80: { text: 'Chubascos ligeros',       theme: 'rain'   },
    81: { text: 'Chubascos moderados',     theme: 'rain'   },
    82: { text: 'Chubascos violentos',     theme: 'storm'  },
    85: { text: 'Chubascos de nieve',      theme: 'snow'   },
    86: { text: 'Chubascos de nieve',      theme: 'snow'   },
    95: { text: 'Tormenta eléctrica',      theme: 'storm'  },
    96: { text: 'Tormenta con granizo',    theme: 'storm'  },
    99: { text: 'Tormenta fuerte',         theme: 'storm'  }
};

const FALLBACK_WEATHER = { text: 'Sin datos', icon: '', theme: 'default' };

function degreesToCompass(deg) {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
    const i = Math.round(deg / 45) % 8;
    return directions[i];
}

function formatTime(isoString) {
    if (!isoString) return '—';
    const t = isoString.split('T')[1] || '';
    return t.slice(0, 5);
}

function showStatus(message, type = '') {
    status.textContent = message;
    status.className = 'status' + (type ? ' ' + type : '');
}

function clearStatus() {
    status.textContent = '';
    status.className = 'status';
}

async function geocodeCity(city) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=es&format=json`;
    const res = await fetch(url);

    if (!res.ok) {
        throw new Error('Error al buscar la ciudad.');
    }

    const data = await res.json();

    if (!data.results || data.results.length === 0) {
        throw new Error(`No se encontró la ciudad "${city}".`);
    }

    const r = data.results[0];
    return {
        latitude:  r.latitude,
        longitude: r.longitude,
        name:      r.name,
        country:   r.country || '',
        admin:     r.admin1 || ''
    };
}

async function fetchWeather(lat, lon) {
    const params = new URLSearchParams({
        latitude: lat,
        longitude: lon,
        current: 'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m',
        timezone: 'auto',
        wind_speed_unit: 'kmh',
        temperature_unit: 'celsius'
    });

    const url = `https://api.open-meteo.com/v1/forecast?${params}`;
    const res = await fetch(url);

    if (!res.ok) {
        throw new Error('Error al obtener el clima.');
    }

    return await res.json();
}

function renderWeather(location, weather) {
    const current = weather.current;
    const code    = current.weather_code;
    const info    = WEATHER_CODES[code] || FALLBACK_WEATHER;

    // Datos textuales
    cityName.textContent    = location.name;
    cityCountry.textContent = [location.admin, location.country].filter(Boolean).join(', ');

    weatherIcon.textContent = info.icon;
    weatherState.textContent= info.text;

    tempValue.textContent   = Math.round(current.temperature_2m);
    windSpeed.textContent   = current.wind_speed_10m.toFixed(1);
    windDir.textContent     = degreesToCompass(current.wind_direction_10m);
    feelsLike.textContent   = Math.round(current.apparent_temperature);
    localTime.textContent   = formatTime(current.time);

    lastUpdate.textContent  = new Date().toLocaleTimeString('es-CO', {
        hour: '2-digit',
        minute: '2-digit'
    });

    document.body.dataset.weather = info.theme;

    card.classList.remove('hidden');
    card.style.animation = 'none';
    void card.offsetWidth;
    card.style.animation = '';
}

async function searchCity(city) {
    if (!city || !city.trim()) {
        showStatus('Escribe el nombre de una ciudad.', 'error');
        return;
    }

    try {
        showStatus('Buscando', 'loading');

        const location = await geocodeCity(city.trim());
        const weather  = await fetchWeather(location.latitude, location.longitude);

        renderWeather(location, weather);
        lastCity = city.trim();
        clearStatus();
    } catch (err) {
        console.error(err);
        showStatus(err.message || 'Ocurrió un error inesperado.', 'error');
    }
}

form.addEventListener('submit', (e) => {
    e.preventDefault();
    searchCity(input.value);
});

quickCities.addEventListener('click', (e) => {
    const btn = e.target.closest('.quick-btn');
    if (!btn) return;
    const city = btn.dataset.city;
    input.value = city;
    searchCity(city);
});

refreshBtn.addEventListener('click', () => {
    if (lastCity) {
        searchCity(lastCity);
    }
});

input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        input.value = '';
    }
});

document.addEventListener('DOMContentLoaded', () => {
    searchCity('Sincelejo');
});
