[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$ExtensionId
)

$ErrorActionPreference = 'Stop'
if ($ExtensionId -cnotmatch '^[a-p]{32}$') {
    throw 'ExtensionId inválido. Copie o ID Chrome de 32 letras a-p mostrado em chrome://extensions.'
}

$agentRoot = Split-Path -Parent $PSScriptRoot
$sourceExe = Join-Path $agentRoot 'publish\win-x64\TIClassroom.ControlAgent.exe'
if (-not (Test-Path -LiteralPath $sourceExe -PathType Leaf)) {
    throw "Executável ausente: $sourceExe. Execute primeiro .\scripts\build.ps1 em Windows com o SDK .NET 8."
}

$installRoot = Join-Path $env:LOCALAPPDATA 'TIClassroomControl'
$agentDir = Join-Path $installRoot 'agent'
$exePath = Join-Path $agentDir 'TIClassroom.ControlAgent.exe'
$manifestPath = Join-Path $installRoot 'com.professoranderson.ticlassroom.control.json'
$registryPath = 'HKCU:\Software\Google\Chrome\NativeMessagingHosts\com.professoranderson.ticlassroom.control'
New-Item -ItemType Directory -Path $agentDir -Force | Out-Null
Copy-Item -LiteralPath $sourceExe -Destination $exePath -Force
[System.IO.File]::WriteAllText((Join-Path $installRoot 'extension-id.txt'), $ExtensionId, [System.Text.UTF8Encoding]::new($false))

$hostManifest = [ordered]@{
    name = 'com.professoranderson.ticlassroom.control'
    description = 'TI Classroom student-approved local mouse and keyboard bridge'
    path = $exePath
    type = 'stdio'
    allowed_origins = @("chrome-extension://$ExtensionId/")
}
$json = $hostManifest | ConvertTo-Json -Depth 4
[System.IO.File]::WriteAllText($manifestPath, $json, [System.Text.UTF8Encoding]::new($false))
New-Item -Path $registryPath -Force | Out-Null
Set-Item -Path $registryPath -Value $manifestPath
Write-Host "Native Messaging host instalado para este usuário: $manifestPath"
Write-Host "Chrome registry HKCU aponta para: $manifestPath"
Write-Warning 'A instalação não requer administrador. Carregue a extensão unpacked com este mesmo ID e reinicie/recarregue-a.'
Write-Warning 'Este build não é assinado. Não distribua o executável sem revisão, assinatura e canal de distribuição confiável.'
