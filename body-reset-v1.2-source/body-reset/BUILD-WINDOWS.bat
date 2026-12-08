@echo off
chcp 65001 >nul
echo === BODY RESET: بناء ملف EXE ===
where node >nul 2>nul || (echo ثبّت Node.js من nodejs.org اولا ثم اعد التشغيل & pause & exit /b)
call npm install || (echo فشل التنزيل، تاكد من الانترنت & pause & exit /b)
call npm test || (echo فشلت الاختبارات & pause & exit /b)
call npm run dist || (echo فشل البناء & pause & exit /b)
echo تم! الملفات في مجلد dist
explorer dist
pause
