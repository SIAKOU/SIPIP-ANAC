@echo off
echo ========================================
echo       SIPIP PRO SYSTEM STARTUP
echo ========================================
echo.

REM Check Python
python --version >nul 2>&1
if errorlevel 1 (
    echo  Python n'est pas installé ou n'est pas dans le PATH
    echo Installez Python 3.8+ depuis python.org
    pause
    exit /b 1
)

REM Check Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo  Node.js n'est pas installé ou n'est pas dans le PATH
    echo Installez Node.js depuis nodejs.org
    pause
    exit /b 1
)

REM Check if in correct directory
if not exist "config\cameras.json" (
    echo  Veuillez exécuter ce script depuis le répertoire SIPIP_PRO
    echo Répertoire actuel: %CD%
    pause
    exit /b 1
)

echo  Prérequis vérifiés
echo.

REM Install dependencies if needed
set /p install=" Installer les dépendances? (O/n): "
if /i "%install%"=="O" if /i not "%install%"=="n" (
    echo Installation des dépendances Python...
    pip install -r requirements.txt
    
    echo Installation des dépendances Backend...
    cd backend
    npm install
    cd ..
    
    echo Installation des dépendances Frontend...
    cd frontend\dashboard
    npm install
    cd ..\..
)

echo.
echo  Démarrage des services SIPIP...
echo.

REM Start services in separate windows
start "SIPIP Backend" cmd /k "cd backend && npm start"
timeout /t 3 /nobreak >nul

start "SIPIP Frontend" cmd /k "cd frontend\dashboard && npm start"
timeout /t 5 /nobreak >nul

start "SIPIP Detection" cmd /k "python detection\sipip_main.py"
timeout /t 2 /nobreak >nul

echo.
echo  Services démarrés:
echo    Backend:   http://localhost:4002
echo    Frontend:  http://localhost:3000
echo    Detection: http://localhost:5000
echo.
echo  Ouvrir le dashboard? (O/n): 
set /p open_dashboard=
if /i "%open_dashboard%"=="O" if /i not "%open_dashboard%"=="n" (
    start http://localhost:3000
)

echo.
echo Appuyez sur une touche pour arrêter tous les services...
pause >nul

echo.
echo  Arrêt des services...
taskkill /FI "WINDOWTITLE eq SIPIP Backend" /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq SIPIP Frontend" /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq SIPIP Detection" /F >nul 2>&1

echo.
echo  Services arrêtés. Au revoir!
timeout /t 3 /nobreak >nul
