// src/hooks/useChat.js

import { useState, useEffect, useCallback } from 'react';
import { chatAPI } from '../services/api';

export const useChat = () => {
    const [messages, setMessages] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [sessionId, setSessionId] = useState(null);

    // Initialize session on mount
    useEffect(() => {
        // Check if session exists in localStorage
        const existingSession = localStorage.getItem('chatbot_session_id');
        if (existingSession) {
            setSessionId(existingSession);
            // Optionally load history
            loadHistory(existingSession);
        }
    }, []);

    // Load conversation history
    const loadHistory = async (sid) => {
        try {
            const response = await chatAPI.getHistory(sid);
            if (response.success && response.data.conversations.length > 0) {
                const historicalMessages = response.data.conversations.map(conv => ({
                    id: conv._id,
                    type: 'history',
                    userMessage: conv.user_query,
                    botMessage: conv.bot_response,
                    timestamp: conv.createdAt,
                }));
                setMessages(historicalMessages);
            }
        } catch (err) {
            console.error('Failed to load history:', err);
        }
    };

    // Send message
    const sendMessage = useCallback(async (query) => {
        if (!query.trim()) return;

        setIsLoading(true);
        setError(null);

        // Optimistically add user message
        const userMsg = {
            id: Date.now(),
            type: 'user',
            text: query,
            timestamp: new Date(),
        };

        setMessages(prev => [...prev, userMsg]);

        try {
            const response = await chatAPI.sendMessage(query, sessionId);

            if (response.success) {
                // Save session ID
                const newSessionId = response.data.session_id;
                if (!sessionId) {
                    setSessionId(newSessionId);
                    localStorage.setItem('chatbot_session_id', newSessionId);
                }

                // Add bot response
                const botMsg = {
                    id: response.data.conversation_id,
                    type: 'bot',
                    text: response.data.response,
                    timestamp: new Date(),
                    conversationId: response.data.conversation_id,
                    responseType: response.data.response_type,
                    confidenceScore: response.data.confidence_score,
                };

                setMessages(prev => [...prev, botMsg]);
            } else {
                throw new Error(response.error || 'Failed to send message');
            }

        } catch (err) {
            setError(err.message || 'Something went wrong. Please try again.');

            // Add error message to chat
            const errorMsg = {
                id: Date.now() + 1,
                type: 'error',
                text: err.message || 'Failed to send message. Please try again.',
                timestamp: new Date(),
            };

            setMessages(prev => [...prev, errorMsg]);

        } finally {
            setIsLoading(false);
        }
    }, [sessionId]);

    // Clear chat
    const clearChat = useCallback(() => {
        setMessages([]);
        setSessionId(null);
        localStorage.removeItem('chatbot_session_id');
    }, []);

    return {
        messages,
        isLoading,
        error,
        sendMessage,
        clearChat,
    };
};