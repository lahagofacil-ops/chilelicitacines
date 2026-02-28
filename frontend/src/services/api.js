import { getToken, removeToken } from './auth';

const API_URL = 'https://api.chilelicitaciones.cl';

async function fetchAPI(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers
  });

  if (response.status === 401 || response.status === 403) {
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) {
      removeToken();
    }
    const err = new Error(data.error || 'Error de autorizacion');
    err.status = response.status;
    err.data = data;
    throw err;
  }

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const err = new Error(data.error || `Error ${response.status}`);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return response.json();
}

export async function register(email, password, phone) {
  return fetchAPI('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, phone: phone || undefined })
  });
}

export async function verify(email, code) {
  return fetchAPI('/api/auth/verify', {
    method: 'POST',
    body: JSON.stringify({ email, code })
  });
}

export async function login(email, password) {
  return fetchAPI('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
}

export async function me() {
  return fetchAPI('/api/auth/me');
}

export async function searchTenders({ q, date, code, estado, region, comuna, tipo, page, limit } = {}) {
  const params = new URLSearchParams();
  if (q) params.append('q', q);
  if (date) params.append('date', date);
  if (code) params.append('code', code);
  if (estado) params.append('estado', estado);
  if (region) params.append('region', region);
  if (comuna) params.append('comuna', comuna);
  if (tipo) params.append('tipo', tipo);
  if (page) params.append('page', page);
  if (limit) params.append('limit', limit);
  return fetchAPI(`/api/tenders/search?${params.toString()}`);
}

export async function getFilters() {
  return fetchAPI('/api/tenders/filters');
}

export async function createPayment() {
  return fetchAPI('/api/payment/create', {
    method: 'POST'
  });
}
