// src/components/AdminDashboard.jsx

import React, { useState, useEffect } from 'react';
import { adminAPI } from '../services/api';

const AdminDashboard = () => {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [token, setToken] = useState(null);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [suggestions, setSuggestions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Check for existing token
    useEffect(() => {
        const savedToken = localStorage.getItem('admin_token');
        if (savedToken) {
            setToken(savedToken);
            setIsLoggedIn(true);
            loadSuggestions(savedToken);
        }
    }, []);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const response = await adminAPI.login(email, password);
            if (response.success) {
                setToken(response.data.token);
                setIsLoggedIn(true);
                localStorage.setItem('admin_token', response.data.token);
                loadSuggestions(response.data.token);
            }
        } catch (err) {
            setError(err.message || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        setIsLoggedIn(false);
        setToken(null);
        localStorage.removeItem('admin_token');
        setSuggestions([]);
    };

    const loadSuggestions = async (authToken) => {
        setLoading(true);
        try {
            const response = await adminAPI.getSuggestions(authToken);
            if (response.success) {
                setSuggestions(response.data.suggestions);
            }
        } catch (err) {
            setError('Failed to load suggestions');
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (suggestionId) => {
        try {
            await adminAPI.approveSuggestion(token, suggestionId);
            // Reload suggestions
            loadSuggestions(token);
        } catch (err) {
            setError('Failed to approve suggestion');
        }
    };

    const handleReject = async (suggestionId) => {
        try {
            await adminAPI.rejectSuggestion(token, suggestionId);
            // Reload suggestions
            loadSuggestions(token);
        } catch (err) {
            setError('Failed to reject suggestion');
        }
    };

    if (!isLoggedIn) {
        return (
            <div className="admin-login">
                <h2>Admin Login</h2>
                <form onSubmit={handleLogin}>
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email"
                        required
                    />
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Password"
                        required
                    />
                    <button type="submit" disabled={loading}>
                        {loading ? 'Logging in...' : 'Login'}
                    </button>
                </form>
                {error && <div className="error">{error}</div>}
            </div>
        );
    }

    return (
        <div className="admin-dashboard">
            <div className="admin-header">
                <h2>Admin Dashboard</h2>
                <button onClick={handleLogout}>Logout</button>
            </div>

            <div className="pending-suggestions">
                <h3>Pending Suggestions ({suggestions.length})</h3>

                {loading && <p>Loading...</p>}

                {suggestions.length === 0 && !loading && (
                    <p>No pending suggestions</p>
                )}

                {suggestions.map(suggestion => (
                    <div key={suggestion._id} className="suggestion-card">
                        <div className="suggestion-query">
                            <strong>User Query:</strong> {suggestion.user_query}
                        </div>

                        <div className="suggestion-original">
                            <strong>Bot Response:</strong> {suggestion.bot_response}
                        </div>

                        <div className="suggestion-new">
                            <strong>Suggested Answer:</strong> {suggestion.suggested_answer}
                        </div>

                        <div className="suggestion-meta">
                            <span>Submitted: {new Date(suggestion.createdAt).toLocaleString()}</span>
                            {suggestion.contact_email && (
                                <span> | Email: {suggestion.contact_email}</span>
                            )}
                        </div>

                        <div className="suggestion-actions">
                            <button
                                onClick={() => handleApprove(suggestion._id)}
                                className="approve-btn"
                            >
                                ✅ Approve
                            </button>
                            <button
                                onClick={() => handleReject(suggestion._id)}
                                className="reject-btn"
                            >
                                ❌ Reject
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {error && <div className="error">{error}</div>}
        </div>
    );
};

export default AdminDashboard;