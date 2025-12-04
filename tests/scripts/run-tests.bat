@echo off
REM ISLA GAIA - Run All Tests Script (Windows) - Simplified Version
REM This script checks if projects exist before running tests

setlocal enabledelayedexpansion

echo ========================================
echo ISLA GAIA - Test Execution Script
echo ========================================
echo.
echo Current directory: %CD%
echo.

REM Create logs directory if it doesn't exist
if not exist "..\logs" mkdir "..\logs"

set TESTS_RUN=0
set TESTS_PASSED=0

REM Check if we're in the correct directory
if not exist "..\package.json" (
    echo [31mError: Must be run from tests\scripts directory[0m
    echo Current: %CD%
    echo Expected: ...\interfacesusabilidade\tests\scripts
    pause
    exit /b 1
)

echo [36mChecking project structure...[0m
echo.

REM ============================================
REM Backend Tests
REM ============================================
echo [36m1. Checking Backend...[0m
if exist "..\..\..\isla-gaia-backend\package.json" (
    echo    [32m✓[0m Backend project found
    echo.

    echo [36m   Running Backend Unit Tests...[0m
    cd ..\..\..\isla-gaia-backend

    REM Check if test script exists
    findstr /C:"test:unit" package.json >nul 2>&1
    if !errorlevel! equ 0 (
        call npm run test:unit 2>&1
        if !errorlevel! equ 0 (
            echo    [32m✓ Backend unit tests passed[0m
            set /a TESTS_PASSED+=1
        ) else (
            echo    [31m✗ Backend unit tests failed[0m
        )
        set /a TESTS_RUN+=1
    ) else (
        echo    [33m⚠ test:unit script not configured - skipping[0m
    )

    cd ..\interfacesusabilidade\tests\scripts
) else (
    echo    [33m⚠ Backend project not found at: ..\..\..\isla-gaia-backend[0m
)
echo.

REM ============================================
REM Frontend Tests
REM ============================================
echo [36m2. Checking Frontend...[0m
if exist "..\..\..\isla-gaia-frontend\package.json" (
    echo    [32m✓[0m Frontend project found
    echo.

    echo [36m   Running Frontend Unit Tests...[0m
    cd ..\..\..\isla-gaia-frontend

    REM Check if test script exists
    findstr /C:"test:unit" package.json >nul 2>&1
    if !errorlevel! equ 0 (
        call npm run test:unit 2>&1
        if !errorlevel! equ 0 (
            echo    [32m✓ Frontend unit tests passed[0m
            set /a TESTS_PASSED+=1
        ) else (
            echo    [31m✗ Frontend unit tests failed[0m
        )
        set /a TESTS_RUN+=1
    ) else (
        echo    [33m⚠ test:unit script not configured - skipping[0m
    )

    cd ..\interfacesusabilidade\tests\scripts
) else (
    echo    [33m⚠ Frontend project not found at: ..\..\..\isla-gaia-frontend[0m
)
echo.

REM ============================================
REM E2E Tests
REM ============================================
echo [36m3. Checking E2E Tests...[0m
cd ..
if exist "package.json" (
    echo    [32m✓[0m Tests project found
    echo.

    echo [36m   Running End-to-End Tests...[0m

    REM Check if test script exists
    findstr /C:"test:e2e" package.json >nul 2>&1
    if !errorlevel! equ 0 (
        call npm run test:e2e 2>&1
        if !errorlevel! equ 0 (
            echo    [32m✓ E2E tests passed[0m
            set /a TESTS_PASSED+=1
        ) else (
            echo    [31m✗ E2E tests failed[0m
        )
        set /a TESTS_RUN+=1
    ) else (
        echo    [33m⚠ test:e2e script not configured - skipping[0m
    )
) else (
    echo    [31m✗ Tests package.json not found[0m
)
cd scripts
echo.

REM ============================================
REM Summary
REM ============================================
echo ========================================
echo Test Summary
echo ========================================
echo.
echo Tests executed: !TESTS_RUN!
echo Tests passed:   !TESTS_PASSED!
echo Tests failed:   !TESTS_RUN! - !TESTS_PASSED!
echo.

if !TESTS_RUN! equ 0 (
    echo [33m⚠ No tests were executed![0m
    echo.
    echo [36mTo set up tests:[0m
    echo   1. Ensure isla-gaia-backend and isla-gaia-frontend directories exist
    echo   2. Run: setup-tests.bat
    echo   3. Configure test scripts in package.json
    echo.
) else (
    if !TESTS_PASSED! equ !TESTS_RUN! (
        echo [32m✓ All tests passed successfully![0m
    ) else (
        echo [31m✗ Some tests failed. Check output above for details.[0m
    )
)

echo ========================================
echo Test run completed: %date% %time%
echo ========================================
echo.

endlocal
pause
