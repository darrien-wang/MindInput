@echo off
chcp 65001 > nul
echo Starting MindInput Application...
echo.

echo [1] Starting Backend Service...
cd backend
start "MindInput Backend" cmd /k "python main.py"
cd ..

timeout /t 3 /nobreak > nul

echo [2] Starting Frontend Application...
cd frontend
start "MindInput Frontend" cmd /k "npm start"
cd ..

echo.
echo ✓ Application is starting...
echo ✓ Backend Service: http://127.0.0.1:8000
echo ✓ Frontend window should appear in a few seconds
echo.
echo How to open Developer Tools:
echo 1. Press Ctrl+Shift+I in the frontend window
echo 2. Or press F12 key
echo 3. Click the Console tab in Developer Tools
echo.
echo Now test voice input and check Console output!
echo.
pause
