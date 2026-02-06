// src/services/api.js

import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 30000,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor (add any auth tokens here if needed)
api.interceptors.request.use(
    (config) => {
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor (handle errors globally)
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 429) {
            // Rate limited
            return Promise.reject(new Error('Too many requests. Please wait a moment.'));
        }

        if (error.response?.status === 403) {
            // Blocked
            return Promise.reject(new Error('Access restricted. Please contact support.'));
        }

        if (error.code === 'ECONNABORTED') {
            // Timeout
            return Promise.reject(new Error('Request timed out. Please try again.'));
        }

        return Promise.reject(error);
    }
);

// API methods
export const chatAPI = {
    /**
     * Send a chat message
     */
    sendMessage: async (query, sessionId = null, userId = 'anonymous') => {
        const response = await api.post('/chat', {
            query,
            session_id: sessionId,
            user_id: userId,
        });
        return response.data;
    },

    /**
     * Get conversation history
     */
    getHistory: async (sessionId) => {
        const response = await api.get(`/chat/history/${sessionId}`);
        return response.data;
    },
};

export const feedbackAPI = {
    /**
     * Submit rating (thumbs up/down)
     */
    submitRating: async (conversationId, rating, comment = '') => {
        const response = await api.post('/feedback/rating', {
            conversation_id: conversationId,
            rating,
            comment,
        });
        return response.data;
    },

    /**
     * Submit suggestion for better answer
     */
    submitSuggestion: async (conversationId, suggestedAnswer, email = '') => {
        const response = await api.post('/feedback/suggest', {
            conversation_id: conversationId,
            suggested_answer: suggestedAnswer,
            contact_email: email,
        });
        return response.data;
    },
};

export const adminAPI = {
    /**
     * Admin login
     */
    login: async (email, password) => {
        const response = await api.post('/admin/login', { email, password });
        return response.data;
    },

    /**
     * Get pending suggestions
     */
    getSuggestions: async (token, page = 1) => {
        const response = await api.get('/admin/suggestions', {
            params: { page },
            headers: { Authorization: `Bearer ${token}` },
        });
        return response.data;
    },

    /**
     * Approve suggestion
     */
    approveSuggestion: async (token, suggestionId, reviewNotes = '') => {
        const response = await api.post(
            `/admin/suggestions/${suggestionId}/approve`,
            { review_notes: reviewNotes },
            { headers: { Authorization: `Bearer ${token}` } }
        );
        return response.data;
    },

    /**
     * Reject suggestion
     */
    rejectSuggestion: async (token, suggestionId, reviewNotes = '') => {
        const response = await api.post(
            `/admin/suggestions/${suggestionId}/reject`,
            { review_notes: reviewNotes },
            { headers: { Authorization: `Bearer ${token}` } }
        );
        return response.data;
    },

    /**
     * Get knowledge base
     */
    getKnowledge: async (token, page = 1) => {
        const response = await api.get('/admin/knowledge', {
            params: { page },
            headers: { Authorization: `Bearer ${token}` },
        });
        return response.data;
    },

    /**
     * Create knowledge
     */
    createKnowledge: async (token, data) => {
        const response = await api.post('/admin/knowledge', data, {
            headers: { Authorization: `Bearer ${token}` },
        });
        return response.data;
    },
};

export default api;