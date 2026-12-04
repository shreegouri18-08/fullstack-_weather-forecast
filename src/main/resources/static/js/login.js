const loginForm = document.getElementById('loginForm');
const loginMessage = document.getElementById('loginMessage');

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  loginMessage.textContent = 'Checking credentials...';

  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;

  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await response.json();

    if (!response.ok) {
      loginMessage.textContent = data.message || 'Login failed.';
      return;
    }

    sessionStorage.setItem('weatherUser', data.username);
    window.location.href = '/';
  } catch (error) {
    loginMessage.textContent = 'Cannot connect to the server.';
  }
});
