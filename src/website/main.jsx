import React from 'react';
import { createRoot } from 'react-dom/client';
import WebsiteApp from './WebsiteApp.jsx';
import './website.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <WebsiteApp />
  </React.StrictMode>
);
