// src/App.js

import React, { useState } from 'react';
import Chat from './components/Chat';
import AdminDashboard from './components/AdminDashboard';
import './styles.css';

function App() {
  const [view, setView] = useState('chat'); // 'chat' or 'admin'

  return (
    <div className="app">
      <nav className="app-nav">
        <button
          onClick={() => setView('chat')}
          className={view === 'chat' ? 'active' : ''}
        >
          Chat
        </button>
        <button
          onClick={() => setView('admin')}
          className={view === 'admin' ? 'active' : ''}
        >
          Admin
        </button>
      </nav>

      <main className="app-main">
        {view === 'chat' ? <Chat /> : <AdminDashboard />}
      </main>
    </div>
  );
}

export default App;