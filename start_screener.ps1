Set-Location "E:\tradingview"

function Test-PortOpen {
    try {
        $client = New-Object System.Net.Sockets.TcpClient
        $iar = $client.BeginConnect("127.0.0.1", 5173, $null, $null)
        $success = $iar.AsyncWaitHandle.WaitOne(300, $false)
        if ($success) {
            $client.EndConnect($iar)
            $client.Close()
            return $true
        }
        $client.Close()
        return $false
    } catch {
        return $false
    }
}

# If server is not listening on 5173, launch it in background
if (-not (Test-PortOpen)) {
    Start-Process -FilePath "npm.cmd" -ArgumentList "run preview -- --port 5173 --host" -WorkingDirectory "E:\tradingview" -WindowStyle Hidden
    
    # Wait for server to become responsive (up to 15 seconds)
    for ($i = 0; $i -lt 30; $i++) {
        Start-Sleep -Milliseconds 500
        if (Test-PortOpen) { break }
    }
}

# Open the default web browser immediately to Trade Screener
Start-Process "http://localhost:5173/"
