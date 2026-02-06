// src/components/Chat.jsx

import React, { useState, useRef, useEffect } from 'react';
import { useChat } from '../hooks/useChat';
import Message from './Message';

const Chat = () => {
    const [input, setInput] = useState('');
    const messagesEndRef = useRef(null);
    const { messages, isLoading, error, sendMessage, clearChat } = useChat();

    // Auto-scroll to bottom
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (input.trim() && !isLoading) {
            sendMessage(input);
            setInput('');
        }
    };

    return (
        <div className="chat-container">
            <div className="chat-header">
                <h1>Support Chat</h1>
                <button onClick={clearChat} className="clear-chat">
                    Clear Chat
                </button>
            </div>

            <div className="chat-messages">
                {messages.length === 0 && (
                    <div className="welcome-message">
                        <h2>👋 How can I help you today?</h2>
                        <p>Ask me anything about our product, pricing, or features.</p>
                    </div>
                )}

                {messages.map(msg => (
                    <Message key={msg.id} message={msg} />
                ))}

                {isLoading && (
                    <div className="message message-bot typing">
                        <div className="typing-indicator">
                            <span></span>
                            <span></span>
                            <span></span>
                        </div>
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSubmit} className="chat-input-form">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Type your question..."
                    disabled={isLoading}
                    maxLength={500}
                    className="chat-input"
                />
                <button
                    type="submit"
                    disabled={isLoading || !input.trim()}
                    className="chat-submit"
                >
                    {isLoading ? '...' : 'Send'}
                </button>
            </form>

            {error && (
                <div className="chat-error">
                    {error}
                </div>
            )}
        </div>
    );
};

export default Chat;