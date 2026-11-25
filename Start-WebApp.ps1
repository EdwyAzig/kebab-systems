$ErrorActionPreference = 'Stop'
$projectPath = Join-Path $PSScriptRoot 'webapp'
$portableNode = Join-Path $PSScriptRoot '.tools\node-x64\node.exe'
if (Test-Path -LiteralPath $portableNode) {
  $nodeExecutable = $portableNode
  $env:Path = (Split-Path $portableNode) + ';' + $env:Path
} else {
  $nodeExecutable = (Get-Command node).Source
}
Push-Location -LiteralPath $projectPath
try {
  & $nodeExecutable 'scripts/run-framework.mjs' dev --hostname 127.0.0.1 --port 5173
} finally {
  Pop-Location
}
