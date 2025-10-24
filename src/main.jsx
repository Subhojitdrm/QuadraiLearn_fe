import React from 'react'
import { createRoot } from 'react-dom/client'
import { App as AntApp } from 'antd';
import App from './App.jsx'
import 'antd/dist/reset.css'
import './styles/variables.css'
import './styles/app.css'
import { TokenProvider } from './context/TokenContext.jsx'

createRoot(document.getElementById('root')).render(
  <TokenProvider>
    <AntApp>
      <App />
    </AntApp>
  </TokenProvider>
)
