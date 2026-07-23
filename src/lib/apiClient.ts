import axios from 'axios';

// Centralized Axios instance for frontend API calls
const apiClient = axios.create({
  baseURL: '/api', // By default, route to Next.js backend API
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor
apiClient.interceptors.request.use(
  (config) => {
    // You can add logic here before request is sent (e.g., auth tokens)
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response) {
      // Handle rate limits (e.g., 429)
      if (error.response.status === 429) {
        console.warn('Rate limit exceeded. Please try again later.');
      }
      // Return custom error object
      console.error('API Error:', error.response.data);
    } else if (error.request) {
      console.error('Network Error or Timeout:', error.request);
    } else {
      console.error('Error in request setup:', error.message);
    }
    return Promise.reject(error);
  }
);

export default apiClient;
