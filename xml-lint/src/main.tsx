import React from 'react'
import ReactDOM from 'react-dom/client'
import './vibe-design/index.css'
import './index.css'
import App from './App'

const root = document.getElementById('root')
if (!root) throw new Error('화면을 표시할 영역을 찾을 수 없습니다.')
ReactDOM.createRoot(root).render(<React.StrictMode><App /></React.StrictMode>)
