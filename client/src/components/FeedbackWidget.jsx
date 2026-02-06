// src/components/FeedbackWidget.jsx

import React, { useState } from 'react';
import { feedbackAPI } from '../services/api';

const FeedbackWidget = ({ conversationId }) => {
    const [rating, setRating] = useState(null);
    const [showSuggestion, setShowSuggestion] = useState(false);
    const [suggestedAnswer, setSuggestedAnswer] = useState('');
    const [email, setEmail] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleRating = async (newRating) => {
        setRating(newRating);
        setIsSubmitting(true);
        setError(null);

        try {
            await feedbackAPI.submitRating(conversationId, newRating);

            if (newRating === 'negative') {
                setShowSuggestion(true);
            } else {
                setSubmitted(true);
            }
        } catch (err) {
            setError('Failed to submit feedback');
            setRating(null);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSuggestion = async (e) => {
        e.preventDefault();

        if (suggestedAnswer.trim().length < 10) {
            setError('Suggestion must be at least 10 characters');
            return;
        }

        setIsSubmitting(true);
        setError(null);

        try {
            await feedbackAPI.submitSuggestion(conversationId, suggestedAnswer, email);
            setSubmitted(true);
        } catch (err) {
            setError('Failed to submit suggestion');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (submitted) {
        return (
            <div className="feedback-success">
                ✅ Thank you for your feedback!
            </div>
        );
    }

    return (
        <div className="feedback-widget">
            {!rating && (
                <div className="feedback-buttons">
                    <p>Was this answer helpful?</p>
                    <button
                        onClick={() => handleRating('positive')}
                        disabled={isSubmitting}
                        className="feedback-btn feedback-positive"
                    >
                        👍 Yes
                    </button>
                    <button
                        onClick={() => handleRating('negative')}
                        disabled={isSubmitting}
                        className="feedback-btn feedback-negative"
                    >
                        👎 No
                    </button>
                </div>
            )}

            {showSuggestion && (
                <form onSubmit={handleSuggestion} className="suggestion-form">
                    <p>Help us improve! What would be a better answer?</p>

                    <textarea
                        value={suggestedAnswer}
                        onChange={(e) => setSuggestedAnswer(e.target.value)}
                        placeholder="Enter a better answer..."
                        rows="4"
                        required
                        minLength={10}
                        maxLength={5000}
                    />

                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email (optional - for follow-up)"
                    />

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="submit-suggestion"
                    >
                        {isSubmitting ? 'Submitting...' : 'Submit Suggestion'}
                    </button>

                    <button
                        type="button"
                        onClick={() => setShowSuggestion(false)}
                        className="cancel-suggestion"
                    >
                        Cancel
                    </button>
                </form>
            )}

            {error && <div className="feedback-error">{error}</div>}
        </div>
    );
};

export default FeedbackWidget;