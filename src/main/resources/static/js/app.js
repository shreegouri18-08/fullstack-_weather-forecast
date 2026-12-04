const form = document.getElementById('weatherForm');
const cityInput = document.getElementById('cityInput');
const message = document.getElementById('message');

const loggedInUser = sessionStorage.getItem('weatherUser');
if (!loggedInUser) {
  window.location.href = '/login.html';
}

if (loggedInUser) {
  document.getElementById('userName').textContent = `Welcome, ${loggedInUser}`;
}

document.getElementById('logoutButton').addEventListener('click', () => {
  sessionStorage.removeItem('weatherUser');
  window.location.href = '/login.html';
});

async function checkStatus() {
  try {
    const response = await fetch('/api/status');
    const data = await response.json();
    const badge = document.getElementById('modeBadge');
    badge.textContent = data.demoMode ? 'Demo mode' : 'Live API mode';
  } catch (error) {
    document.getElementById('modeBadge').textContent = 'Server offline';
  }
}

async function searchWeather(city) {
  message.textContent = 'Loading weather...';
  try {
    const response = await fetch(`/api/weather?city=${encodeURIComponent(city)}`);
    const data = await response.json();
    if (!response.ok) {
      message.textContent = data.error || 'Unable to find weather.';
      return;
    }
    renderWeather(data);
    message.textContent = `Weather for ${data.city} loaded successfully.`;
    cityInput.value = '';
    loadHistory();
  } catch (error) {
    message.textContent = 'Cannot connect to the backend. Make sure Spring Boot is running.';
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (city) searchWeather(city);
});

function renderWeather(data) {
  document.getElementById('weatherSection').classList.remove('hidden');
  document.getElementById('location').textContent = `${data.city}, ${data.country}`;
  document.getElementById('temperature').textContent = data.temperature;
  document.getElementById('feelsLike').textContent = data.feelsLike;
  document.getElementById('humidity').textContent = data.humidity;
  document.getElementById('wind').textContent = data.windSpeed;
  document.getElementById('condition').textContent = data.description;
  document.getElementById('weatherIcon').src = `https://openweathermap.org/img/wn/${data.icon}@4x.png`;

  const list = document.getElementById('forecastList');
  list.innerHTML = '';
  data.forecast.forEach((day) => {
    const item = document.createElement('div');
    item.className = 'forecast-item';
    item.innerHTML = `
      <strong>${formatDate(day.date)}</strong>
      <img src="https://openweathermap.org/img/wn/${day.icon}@2x.png" alt="${day.condition}">
      <strong>${day.temperature}</strong>
      <span>${day.condition}</span>`;
    list.appendChild(item);
  });
}

function formatDate(dateText) {
  const date = new Date(`${dateText}T00:00:00`);
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

async function loadHistory() {
  try {
    const response = await fetch('/api/history');
    const history = await response.json();
    const list = document.getElementById('historyList');
    if (!history.length) {
      list.innerHTML = '<p class="empty">No searches saved yet.</p>';
      return;
    }
    list.innerHTML = '';
    history.slice(0, 8).forEach((item) => {
      const card = document.createElement('div');
      card.className = 'history-item';
      card.innerHTML = `<strong>${item.city}</strong><span>${item.temperature} · ${item.condition}</span>`;
      card.addEventListener('click', () => searchWeather(item.city));
      list.appendChild(card);
    });
  } catch (error) {
    document.getElementById('historyList').innerHTML = '<p class="empty">History unavailable.</p>';
  }
}

document.getElementById('clearHistory').addEventListener('click', async () => {
  await fetch('/api/history', { method: 'DELETE' });
  loadHistory();
});

checkStatus();
loadHistory();
