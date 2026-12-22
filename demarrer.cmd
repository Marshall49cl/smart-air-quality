@echo off
rem Demarre tout le projet. Une fenetre par programme : la fermer arrete le programme.
cd /d "%~dp0"
set "PATH=%PATH%;C:\Program Files\mosquitto"
if not exist backend\.env (
  echo Il manque backend\.env : voir le README.
  pause
  exit /b 1
)
rem La base locale ne sert que si .env pointe vers elle
findstr /b /c:"MONGODB_URI=mongodb://127.0.0.1:27018" backend\.env >nul && start "Base MongoDB" /min /d backend cmd /k npm run mongo:local
start "Broker MQTT" /min /d broker cmd /k mosquitto -c mosquitto.conf -v
timeout /t 8 /nobreak >nul
start "Serveur" /min /d backend cmd /k npm start
timeout /t 4 /nobreak >nul
start "Faux ESP32 (touches 1 2 3 = polluer)" /d backend cmd /k npm run faux-esp32
start "Site" /min /d frontend cmd /k npm run dev
timeout /t 4 /nobreak >nul
start "" http://localhost:5173
