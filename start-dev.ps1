# Starts the FruitSketch backend (Flask on :5000) and frontend (Vite on :5173).
# Run from the project root:  powershell -ExecutionPolicy Bypass -File .\start-dev.ps1

$ErrorActionPreference = "Continue"
$root    = Split-Path -Parent $MyInvocation.MyCommand.Path
$backend = Join-Path $root "image_upload_project"
$venvPython = Join-Path $backend "venv\Scripts\python.exe"

# ---- 1. Backend -----------------------------------------------------------
Write-Host "==> Starting FruitSketch backend on http://localhost:5000" -ForegroundColor Cyan

# If something is already serving on :5000, reuse it instead of failing to bind.
$existing = Get-NetTCPConnection -LocalPort 5000 -State Listen -ErrorAction SilentlyContinue
if ($existing) {
    Write-Host "    port 5000 is already in use (PID $($existing[0].OwningProcess)) - reusing it" -ForegroundColor Yellow
} else {
    if (Test-Path $venvPython) {
        $python = $venvPython
    } else {
        Write-Host "    venv not found - falling back to system python" -ForegroundColor Yellow
        $python = "python"
    }
    $flask = Start-Process -FilePath $python -ArgumentList "app.py" `
        -WorkingDirectory $backend -PassThru -WindowStyle Hidden `
        -RedirectStandardOutput (Join-Path $backend "flask_out.log") `
        -RedirectStandardError  (Join-Path $backend "flask_err.log")
    Write-Host "    started (PID $($flask.Id)); logs in image_upload_project\flask_*.log"
}

# Wait for the PORT to listen, then confirm with one HTTP request to the same
# URL the browser uses (localhost). Flask is dual-stack now, so this is fast.
$ready = $false
$deadline = (Get-Date).AddSeconds(60)
while ((Get-Date) -lt $deadline) {
    if (Get-NetTCPConnection -LocalPort 5000 -State Listen -ErrorAction SilentlyContinue) {
        try {
            $r = Invoke-WebRequest "http://localhost:5000/auth/me" -UseBasicParsing -TimeoutSec 8
            if ($r.StatusCode -eq 200) { $ready = $true; break }
        } catch {
            # fall back to IPv4 in case this machine resolves localhost oddly
            try {
                $r = Invoke-WebRequest "http://127.0.0.1:5000/auth/me" -UseBasicParsing -TimeoutSec 8
                if ($r.StatusCode -eq 200) { $ready = $true; break }
            } catch { }
        }
    }
    Start-Sleep -Milliseconds 400
}

if ($ready) {
    Write-Host "    backend is up: http://localhost:5000" -ForegroundColor Green
} else {
    Write-Host "    backend did NOT respond within 60s." -ForegroundColor Red
    $errLog = Join-Path $backend "flask_err.log"
    if (Test-Path $errLog) {
        Write-Host "    ---- flask_err.log (tail) ----" -ForegroundColor DarkYellow
        Get-Content $errLog -Tail 12 | ForEach-Object { Write-Host "    $_" -ForegroundColor DarkYellow }
    } else {
        Write-Host "    No flask_err.log - was the process blocked (antivirus / firewall)?" -ForegroundColor Red
    }
}

# Check that the AI model loads, and show why if it doesn't.
try {
    Invoke-WebRequest "http://127.0.0.1:5000/predict/health" -UseBasicParsing -TimeoutSec 30 | Out-Null
    Write-Host "    AI model is ready" -ForegroundColor Green
} catch {
    Write-Host "    AI is NOT working: $($_.Exception.Message) $($_.ErrorDetails.Message)" -ForegroundColor Red
    Write-Host "    Stop any old backend on port 5000, install image_upload_project\requirements.txt and retry." -ForegroundColor Red
}

# ---- 2. Frontend ----------------------------------------------------------
Write-Host "==> Starting FruitSketch frontend on http://localhost:5173" -ForegroundColor Cyan
Write-Host "    Press Ctrl+C to stop the frontend. The backend keeps running; stop it with:"
Write-Host "    Get-NetTCPConnection -LocalPort 5000 -State Listen | ForEach-Object { Stop-Process -Id `$_.OwningProcess -Force }"
Set-Location $root
npm run dev
