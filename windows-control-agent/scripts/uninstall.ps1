[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$registryPath = 'HKCU:\Software\Google\Chrome\NativeMessagingHosts\com.professoranderson.ticlassroom.control'
$installRoot = Join-Path $env:LOCALAPPDATA 'TIClassroomControl'
if (Test-Path -LiteralPath $registryPath) {
    Remove-Item -LiteralPath $registryPath -Recurse -Force
}
if (Test-Path -LiteralPath $installRoot) {
    Remove-Item -LiteralPath $installRoot -Recurse -Force
}
Write-Host 'Agente e registro Native Messaging removidos para este usuário.'
Write-Host 'Remova a extensão separadamente em chrome://extensions.'
