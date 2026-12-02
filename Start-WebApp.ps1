$ErrorActionPreference = 'Stop'

$projectRoot = $PSScriptRoot
$projectPath = Join-Path $projectRoot 'webapp'
$linkPath = Join-Path $projectPath 'node_modules'
$portalFile = Join-Path $projectRoot '.tools\node-modules-portals.json'
$portableNode = Join-Path $projectRoot '.tools\node-x64\node.exe'

function Get-MachineKey {
  return ('{0}|{1}' -f $env:COMPUTERNAME, $env:USERNAME).ToUpperInvariant()
}

function Read-PortalConfig {
  if (-not (Test-Path -LiteralPath $portalFile)) {
    return [pscustomobject]@{
      preferredFolderNames = @(
        'kebab-systems-webapp-deps'
        'kebab-studio-webapp'
        'kebab-systems-webapp-node_modules'
      )
      machines = [ordered]@{}
    }
  }
  return Get-Content -LiteralPath $portalFile -Raw -Encoding UTF8 | ConvertFrom-Json
}

function Save-PortalConfig {
  param([Parameter(Mandatory)] $Config)
  $toolsDir = Split-Path -Parent $portalFile
  if (-not (Test-Path -LiteralPath $toolsDir)) {
    New-Item -ItemType Directory -Force -Path $toolsDir | Out-Null
  }
  $json = $Config | ConvertTo-Json -Depth 8
  Set-Content -LiteralPath $portalFile -Value $json -Encoding UTF8
}

function Test-NodeModulesReady {
  param([Parameter(Mandatory)][string] $Path)
  $markers = @(
    (Join-Path $Path 'vinext\dist\cli.js')
    (Join-Path $Path '.bin\vinext.cmd')
  )
  foreach ($marker in $markers) {
    if (Test-Path -LiteralPath $marker) { return $true }
  }
  return $false
}

function Find-LocalDownloadsNodeModules {
  param($Config)

  $downloads = Join-Path $env:USERPROFILE 'Downloads'
  if (-not (Test-Path -LiteralPath $downloads)) {
    return $null
  }

  $preferred = @($Config.preferredFolderNames)
  if (-not $preferred -or $preferred.Count -eq 0) {
    $preferred = @(
      'kebab-systems-webapp-deps'
      'kebab-studio-webapp'
      'kebab-systems-webapp-node_modules'
    )
  }

  foreach ($name in $preferred) {
    $candidate = Join-Path $downloads (Join-Path $name 'node_modules')
    if (Test-NodeModulesReady -Path $candidate) {
      return $candidate
    }
  }

  $dirs = Get-ChildItem -LiteralPath $downloads -Directory -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -match 'kebab' }
  foreach ($dir in $dirs) {
    $candidate = Join-Path $dir.FullName 'node_modules'
    if (Test-NodeModulesReady -Path $candidate) {
      return $candidate
    }
  }

  return $null
}

function Resolve-PortalTarget {
  param($Config)

  $key = Get-MachineKey
  $username = $env:USERNAME
  $computer = $env:COMPUTERNAME

  if ($Config.machines) {
    $exact = $Config.machines.PSObject.Properties | Where-Object {
      $_.Name.ToUpperInvariant() -eq $key
    } | Select-Object -First 1
    if ($exact -and $exact.Value.nodeModules -and (Test-NodeModulesReady -Path $exact.Value.nodeModules)) {
      return [pscustomobject]@{
        Key = $exact.Name
        Label = $exact.Value.label
        NodeModules = $exact.Value.nodeModules
        Source = 'registry'
      }
    }

    foreach ($prop in $Config.machines.PSObject.Properties) {
      $entry = $prop.Value
      $names = @()
      if ($entry.usernames) { $names += @($entry.usernames) }
      if ($prop.Name -match '(?i)^fl3iz$') { $names += 'fl3iz' }
      if ($names -contains $username -and $entry.nodeModules -and (Test-NodeModulesReady -Path $entry.nodeModules)) {
        return [pscustomobject]@{
          Key = $prop.Name
          Label = $entry.label
          NodeModules = $entry.nodeModules
          Source = 'registry-user'
        }
      }
      if ($prop.Name -match [regex]::Escape($computer) -and $entry.nodeModules -and (Test-NodeModulesReady -Path $entry.nodeModules)) {
        return [pscustomobject]@{
          Key = $prop.Name
          Label = $entry.label
          NodeModules = $entry.nodeModules
          Source = 'registry-computer'
        }
      }
    }
  }

  $discovered = Find-LocalDownloadsNodeModules -Config $Config
  if ($discovered) {
    return [pscustomobject]@{
      Key = $key
      Label = "Computer locale ($computer / $username)"
      NodeModules = $discovered
      Source = 'discover'
    }
  }

  return $null
}

function Get-JunctionTarget {
  param([Parameter(Mandatory)][string] $Path)
  if (-not (Test-Path -LiteralPath $Path)) { return $null }
  $item = Get-Item -LiteralPath $Path -Force
  if (-not ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { return $null }
  if ($item.Target -and $item.Target.Count -gt 0) {
    return [string](@($item.Target)[0])
  }
  return $null
}

function Connect-NodeModulesPortal {
  param(
    [Parameter(Mandatory)][string] $LinkPath,
    [Parameter(Mandatory)][string] $TargetPath
  )

  $targetFull = [IO.Path]::GetFullPath($TargetPath)
  if (-not (Test-NodeModulesReady -Path $targetFull)) {
    throw "Porta node_modules non pronta: $targetFull"
  }

  $current = Get-JunctionTarget -Path $LinkPath
  if ($current) {
    try {
      $currentFull = [IO.Path]::GetFullPath($current)
    } catch {
      $currentFull = $current
    }
    if ($currentFull -eq $targetFull -and (Test-NodeModulesReady -Path $LinkPath)) {
      Write-Host "Porta gia connessa -> $targetFull"
      return
    }
  }

  if (Test-Path -LiteralPath $LinkPath) {
    $item = Get-Item -LiteralPath $LinkPath -Force
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
      cmd /c "rmdir `"$LinkPath`"" | Out-Null
    } else {
      # Cartella reale (es. installazione errata su D:): spostala e collega la porta.
      $trashName = 'node_modules_trash_' + [guid]::NewGuid().ToString('n')
      $parent = Split-Path -Parent $LinkPath
      Rename-Item -LiteralPath $LinkPath -NewName $trashName
      Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', "rmdir /s /q `"$(Join-Path $parent $trashName)`"" -WindowStyle Hidden | Out-Null
    }
  }

  $created = cmd /c "mklink /J `"$LinkPath`" `"$targetFull`""
  Write-Host $created
  if (-not (Test-NodeModulesReady -Path $LinkPath)) {
    throw "Giunzione creata ma vinext non risulta raggiungibile da $LinkPath"
  }
}

function Update-PortalRegistry {
  param(
    [Parameter(Mandatory)] $Config,
    [Parameter(Mandatory)] $Portal
  )

  $key = Get-MachineKey
  if (-not $Config.machines) {
    $Config | Add-Member -NotePropertyName machines -NotePropertyValue ([pscustomobject]@{}) -Force
  }

  $entry = [pscustomobject]@{
    label = $Portal.Label
    nodeModules = $Portal.NodeModules
    computerName = $env:COMPUTERNAME
    username = $env:USERNAME
    updatedAt = (Get-Date).ToString('s')
  }

  $machinesHash = [ordered]@{}
  foreach ($prop in $Config.machines.PSObject.Properties) {
    if ($prop.Name.ToUpperInvariant() -eq $key) { continue }
    $machinesHash[$prop.Name] = $prop.Value
  }
  $machinesHash[$key] = $entry
  $Config.machines = [pscustomobject]$machinesHash
  if (-not $Config.preferredFolderNames) {
    $Config | Add-Member -NotePropertyName preferredFolderNames -NotePropertyValue @(
      'kebab-systems-webapp-deps'
      'kebab-studio-webapp'
      'kebab-systems-webapp-node_modules'
    ) -Force
  }
  if (-not $Config.description) {
    $Config | Add-Member -NotePropertyName description -NotePropertyValue 'Porte locali per node_modules fuori dal drive del progetto.' -Force
  }
  Save-PortalConfig -Config $Config
}

# --- Avvio ---
$config = Read-PortalConfig
$portal = Resolve-PortalTarget -Config $config
if (-not $portal) {
  $hint = Join-Path $env:USERPROFILE 'Downloads\kebab-systems-webapp-deps\node_modules'
  throw @"
Nessuna porta node_modules trovata per questo computer ($env:COMPUTERNAME / $env:USERNAME).
Installa le dipendenze in Downloads (es. $hint) e rilancia.
"@
}

Write-Host ("Computer: {0} / {1}" -f $env:COMPUTERNAME, $env:USERNAME)
Write-Host ("Porta:    {0}" -f $portal.Label)
Write-Host ("Origine:  {0}" -f $portal.Source)
Write-Host ("Target:   {0}" -f $portal.NodeModules)

Connect-NodeModulesPortal -LinkPath $linkPath -TargetPath $portal.NodeModules
Update-PortalRegistry -Config $config -Portal $portal

if (Test-Path -LiteralPath $portableNode) {
  $nodeExecutable = $portableNode
  $env:Path = (Split-Path $portableNode) + ';' + $env:Path
} else {
  $nodeExecutable = (Get-Command node).Source
}

$env:npm_config_cpu = 'x64'
$env:npm_config_os = 'win32'

Push-Location -LiteralPath $projectPath
try {
  & $nodeExecutable 'scripts/run-framework.mjs' dev --hostname 127.0.0.1 --port 5173
} finally {
  Pop-Location
}
