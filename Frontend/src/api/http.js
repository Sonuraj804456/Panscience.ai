const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export async function request(
  path,
  { method = 'GET', body, token, responseType = 'json' } = {}
) {
  const headers = {};

  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined
  });

  if (!response.ok) {
    const isJson = response.headers.get('content-type')?.includes('application/json');
    const data = isJson ? await response.json() : null;
    throw new Error(data?.message || 'Request failed');
  }

  if (responseType === 'blob') {
    return response.blob();
  }

  if (responseType === 'text') {
    return response.text();
  }

  const isJson = response.headers.get('content-type')?.includes('application/json');
  return isJson ? response.json() : null;
}
