@echo off
setlocal
set "PATH=C:\Users\User\.nodejs\node-v20.18.0-win-x64;%PATH%"

echo Starting Portfolio Backend (http://localhost:3001)...
start "Portfolio Backend (3001)" cmd /k "cd /d C:\Users\User\Desktop\portfolio-backend && npm start"

echo Starting Portfolio Frontend (http://localhost:3000)...
start "Portfolio Frontend (3000)" cmd /k "cd /d ""C:\Users\User\Desktop\ანდრია ციციშვილი - დავალება 2"" && npm run dev"

timeout /t 3 /nobreak >nul
start "" "http://localhost:3000/backend"
