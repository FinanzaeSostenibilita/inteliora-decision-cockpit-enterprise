import React from 'react';
import { createRoot } from 'react-dom/client';

import App from './App.jsx';

import './styles/enterprise.css';
import './styles/enterprise-layout.css';
import './styles/enterprise-tokens.css';

createRoot(document.getElementById('root')).render(<App />);