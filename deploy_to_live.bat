@echo off
REM Deploy React App to staahbookingreport.staah.net
REM This script uploads the built React app to the production server

echo 🚀 Starting deployment to staahbookingreport.staah.net...

REM Configuration
set SERVER_IP=20.0.0.250
set SERVER_USER=shrey
set KEY_PATH=C:\Users\Yash.Mandaviwala\Desktop\key\staah.pem
set LOCAL_DIST_PATH=.\dist
set REMOTE_PATH=/home/shrey/
set FINAL_PATH=/home/staah/react-frontend

REM Check if dist folder exists
if not exist "%LOCAL_DIST_PATH%" (
    echo ❌ Error: dist folder not found. Please run 'npm run build' first.
    pause
    exit /b 1
)

echo 📦 Building React application...
call npm run build

if %errorlevel% neq 0 (
    echo ❌ Error: Build failed. Please fix build errors and try again.
    pause
    exit /b 1
)

echo ✅ Build completed successfully!

echo 📤 Uploading files to server...
REM Upload dist contents to server
scp -i "%KEY_PATH%" -r "%LOCAL_DIST_PATH%"/* "%SERVER_USER%@%SERVER_IP%:%REMOTE_PATH%"

if %errorlevel% neq 0 (
    echo ❌ Error: Upload failed. Please check your connection and credentials.
    pause
    exit /b 1
)

echo ✅ Files uploaded successfully!

echo 🔧 Deploying to production directory...
REM SSH into server and move files to production directory
ssh -i "%KEY_PATH%" "%SERVER_USER%@%SERVER_IP%" "sudo rm -rf %FINAL_PATH%/* && sudo mv %REMOTE_PATH%dist/* %FINAL_PATH%/ && sudo chown -R www-data:www-data %FINAL_PATH% && sudo chmod -R 755 %FINAL_PATH% && sudo systemctl reload apache2 && rm -rf %REMOTE_PATH%dist"

if %errorlevel% eq 0 (
    echo 🎉 Deployment completed successfully!
    echo 🌐 Your React app is now live at: https://staahbookingreport.staah.net
    echo 📊 Backend API is running on port 5002
) else (
    echo ❌ Error: Deployment failed. Please check the server logs.
)

pause
