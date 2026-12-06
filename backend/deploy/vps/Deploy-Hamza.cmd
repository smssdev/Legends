@echo off
rem Double-click: Hamza's deploy (README.md section 8). His own key (%USERPROFILE%\.ssh\glm_deploy) opens only
rem legends-deploy on the server (command= in authorized_keys): the latest restructure/app-website, refused while a
rem match is live or starts within 30 minutes. Nothing else on the server is reachable with it.
set KEY=%USERPROFILE%\.ssh\glm_deploy
if not exist "%KEY%" (
  echo No key at %KEY%. Make it once: ssh-keygen -t ed25519 -f "%KEY%" -C hamza-deploy
  echo then send the .pub file to the owner to add on the server.
  pause
  exit /b 1
)
ssh -i "%KEY%" -o StrictHostKeyChecking=accept-new root@189.105.39.120
echo.
pause
