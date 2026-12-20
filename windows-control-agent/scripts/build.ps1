[CmdletBinding()]
param(
    [ValidateSet('win-x64')]
    [string]$Runtime = 'win-x64'
)

$ErrorActionPreference = 'Stop'
$agentRoot = Split-Path -Parent $PSScriptRoot
$project = Join-Path $agentRoot 'src\TIClassroom.ControlAgent\TIClassroom.ControlAgent.csproj'
$output = Join-Path $agentRoot "publish\$Runtime"

if (-not (Get-Command dotnet -ErrorAction SilentlyContinue)) {
    throw 'O SDK .NET 8 não foi encontrado. Execute este script em uma máquina Windows com .NET 8 SDK instalado.'
}

dotnet publish $project -c Release -r $Runtime --self-contained true `
    -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true `
    -o $output
if ($LASTEXITCODE -ne 0) { throw "dotnet publish falhou com código $LASTEXITCODE." }
Write-Host "Agente compilado em: $output"
Write-Warning 'O executável resultante não está assinado; valide e assine-o antes de distribuir.'
