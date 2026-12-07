param(
    [string]$Php = 'php',
    [Parameter(Mandatory)][string]$Nginx,
    [Parameter(Mandatory)][string]$PgBin
)

$ErrorActionPreference = 'Stop'
$backend = (Resolve-Path (Join-Path $PSScriptRoot '../backend')).Path
$lab = Join-Path ([IO.Path]::GetTempPath()) ('is803-44-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path (Join-Path $lab 'logs'),(Join-Path $lab 'temp') -Force | Out-Null
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'nginx.conf') -Destination (Join-Path $lab 'nginx.conf')
$db = Join-Path $lab 'db'
$pgCtl = Join-Path $PgBin 'pg_ctl.exe'
$router = Join-Path $backend 'vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php'
$env:APP_BASE_PATH = $backend
$env:APP_ENV = 'local'
$env:APP_DEBUG = 'false'
$env:LOG_CHANNEL = 'stderr'
$env:CACHE_STORE = 'array'
$env:DB_CONNECTION = 'pgsql'
$env:DB_HOST = '127.0.0.1'
$env:DB_PORT = '55584'
$env:DB_DATABASE = 'postgres'
$env:DB_USERNAME = 'postgres'
$env:DB_PASSWORD = ''
$env:DB_URL = ''
$env:DB_SSLMODE = 'disable'
$env:DB_CONNECT_TIMEOUT = '2'

function Run-Checked($Program, [string[]]$Arguments) {
    & $Program @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Program returned $LASTEXITCODE" }
}

function Start-Api($Name, $Port, $Suffix) {
    $env:APP_INSTANCE_ID = $Name
    $options = @{
        FilePath = $Php
        ArgumentList = @('-S', "127.0.0.1:$Port", ('"' + $router + '"'))
        WorkingDirectory = (Join-Path $backend 'public')
        WindowStyle = 'Hidden'
        PassThru = $true
        RedirectStandardOutput = (Join-Path $lab "logs/$Name-$Suffix.out")
        RedirectStandardError = (Join-Path $lab "logs/$Name-$Suffix.err")
    }
    Start-Process @options
}

function Wait-Listen($Port) {
    for ($i = 0; $i -lt 40; $i++) {
        $tcp = [Net.Sockets.TcpClient]::new()
        try { $tcp.Connect('127.0.0.1', $Port); return }
        catch { Start-Sleep -Milliseconds 200 }
        finally { $tcp.Dispose() }
    }
    throw "Could not connect to port $Port"
}

function Probe($Port, $Route) {
    $id = [guid]::NewGuid().ToString()
    $body = Join-Path $lab 'response.json'
    $headers = Join-Path $lab 'response.headers'
    $curlArgs = @('--silent','--show-error','--max-time','8','--output',$body,'--dump-header',$headers,
        '--write-out','%{http_code} %{time_total}','-H',"X-Correlation-ID: $id","http://127.0.0.1:$Port/api/$Route")
    $metrics = & curl.exe @curlArgs
    if ($LASTEXITCODE -ne 0) { throw "curl failed for $Route on $Port" }
    $status, $seconds = $metrics.Split(' ')
    $response = [IO.File]::ReadAllText($body) | ConvertFrom-Json
    $headerText = [IO.File]::ReadAllText($headers)
    if ($headerText -notmatch ('(?im)^X-Correlation-ID:\s*'+[regex]::Escape($id)+'\s*$')) {
        throw "Response correlation mismatch for $id"
    }
    [ordered]@{
        route=$Route; http=[int]$status; seconds=$seconds; instance=$response.instance_id
        correlation_id=$id; body=$response
    }
}

function Stop-Api($Process) {
    if ($Process -and !$Process.HasExited) {
        Stop-Process -Id $Process.Id
        $Process.WaitForExit()
    }
}

function Probe-DatabasePhase($Expected) {
    $samples = @(for ($i = 0; $i -lt 3; $i++) { Probe 18401 health; Probe 18401 ready })
    if ($samples | Where-Object {
        ($_.route -eq 'health' -and $_.http -ne 200) -or ($_.route -eq 'ready' -and $_.http -ne $Expected)
    }) { throw 'Unexpected database phase results' }
    $samples
}

function Probe-ProxyPhase {
    $samples = @(1..10 | ForEach-Object { Probe 18480 health })
    if ($samples | Where-Object http -NE 200) { throw 'The proxy returned a failed response' }
    $samples
}

Write-Host "LAB=$lab"
Run-Checked (Join-Path $PgBin 'initdb.exe') @('-D', $db, '-U', 'postgres', '--auth=trust', '--no-locale', '-E', 'UTF8')
$startPg = @('-D',$db,'-l',(Join-Path $lab 'logs/postgres.log'),'-o','-h 127.0.0.1 -p 55584','-w','start')
$stopPg = @('-D',$db,'-m','fast','-w','stop')
$postgres = $false
$a = $b = $proxy = $null
try {
    Run-Checked $pgCtl $startPg
    $postgres = $true
    $a = Start-Api A 18401 initial
    $b = Start-Api B 18402 initial
    Wait-Listen 18401
    Wait-Listen 18402

    $dbBefore = @(Probe-DatabasePhase 200)
    Run-Checked $pgCtl $stopPg
    $postgres = $false
    $dbDuring = @(Probe-DatabasePhase 503)
    Run-Checked $pgCtl $startPg
    $postgres = $true
    $dbAfter = @(Probe-DatabasePhase 200)

    $prefix = $lab.Replace('\','/') + '/'
    Run-Checked $Nginx @('-p',$prefix,'-c','nginx.conf','-t','-e','stderr')
    $proxy = Start-Process -FilePath $Nginx -ArgumentList @('-p',('"' + $prefix + '"'),'-c','nginx.conf') -WorkingDirectory $lab -WindowStyle Hidden -PassThru
    Wait-Listen 18480
    $proxyBefore = @(Probe-ProxyPhase)
    if (@($proxyBefore.instance | Sort-Object -Unique).Count -ne 2) { throw 'Both instances should receive requests' }
    Stop-Api $a
    $proxyDuring = @(Probe-ProxyPhase)
    if ($proxyDuring | Where-Object instance -NE B) { throw 'Only B should respond while A is stopped' }
    $a = Start-Api A 18401 restored
    Wait-Listen 18401
    Start-Sleep -Seconds 6
    $proxyAfter = @(Probe-ProxyPhase)
    if (@($proxyAfter.instance | Sort-Object -Unique).Count -ne 2) { throw 'Expected both instances after recovery' }

    $appLogs = @(Get-ChildItem (Join-Path $lab 'logs') -Filter '*.err' | ForEach-Object {
        Get-Content -LiteralPath $_.FullName -Encoding UTF8 | ForEach-Object {
            if ($_ -match 'observabilidad\.sonda (\{.*?\})') { $matches[1] | ConvertFrom-Json }
        }
    })
    $proxyLogs = @(Get-Content -LiteralPath (Join-Path $lab 'logs/access.log') -Encoding UTF8 | ForEach-Object { $_ | ConvertFrom-Json })
    $all = $dbBefore + $dbDuring + $dbAfter + $proxyBefore + $proxyDuring + $proxyAfter
    foreach ($sample in $all) {
        $matchesApp = @($appLogs | Where-Object correlation_id -EQ $sample.correlation_id)
        if ($matchesApp.Count -ne 1 -or $matchesApp[0].http -ne $sample.http -or $matchesApp[0].instance_id -ne $sample.instance) {
            throw "Missing application log for $($sample.correlation_id)"
        }
    }
    foreach ($sample in ($proxyBefore + $proxyDuring + $proxyAfter)) {
        $matchesProxy = @($proxyLogs | Where-Object correlation_id -EQ $sample.correlation_id)
        if ($matchesProxy.Count -ne 1 -or $matchesProxy[0].http -ne $sample.http -or $matchesProxy[0].instance_id -ne $sample.instance) {
            throw "Missing proxy log for $($sample.correlation_id)"
        }
    }

    $data = [ordered]@{
        database=@{before=$dbBefore;during=$dbDuring;after=$dbAfter}
        proxy=@{before=$proxyBefore;during=$proxyDuring;after=$proxyAfter}
        app_logs=$appLogs; proxy_logs=$proxyLogs
    }
    $evidencePath = Join-Path $lab 'evidencia.json'
    [IO.File]::WriteAllText($evidencePath,($data | ConvertTo-Json -Depth 8))
    Write-Output "EVIDENCIA=$evidencePath"
} finally {
    if ($proxy -and !$proxy.HasExited) {
        & $Nginx -p $prefix -c nginx.conf -s quit
    }
    Stop-Api $a
    Stop-Api $b
    if ($postgres) { Run-Checked $pgCtl $stopPg }
}
