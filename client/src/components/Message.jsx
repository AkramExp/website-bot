// src/components/Message.jsx

import React, { useState } from 'react';
import FeedbackWidget from './FeedbackWidget';

const Message = ({ message }) => {
    const [showFeedback, setShowFeedback] = useState(false);

    if (message.type === 'user') {
        return (
            <div className="message message-user">
                <div className="message-content">
                    {message.text}
                </div>
                <div className="message-time">
                    {new Date(message.timestamp).toLocaleTimeString()}
                </div>
            </div>
        );
    }

    if (message.type === 'bot') {
        return (
            <div className="message message-bot">
                <div className="message-content">
                    {message.text}

                    {/* Show confidence indicator if low */}
                    {message.confidenceScore && message.confidenceScore < 0.75 && (
                        <div className="message-warning">
                            ⚠️ I'm not very confident about this answer
                        </div>
                    )}
                </div>

                <div className="message-footer">
                    <div className="message-time">
                        {new Date(message.timestamp).toLocaleTimeString()}
                    </div>

                    {message.conversationId && (
                        <button
                            className="feedback-toggle"
                            onClick={() => setShowFeedback(!showFeedback)}
                        >
                            {showFeedback ? 'Hide Feedback' : 'Give Feedback'}
                        </button>
                    )}
                </div>

                {showFeedback && message.conversationId && (
                    <FeedbackWidget conversationId={message.conversationId} />
                )}
            </div>
        );
    }

    if (message.type === 'error') {
        return (
            <div className="message message-error">
                <div className="message-content">
                    ❌ {message.text}
                </div>
            </div>
        );
    }

    return null;
};

export default Message;