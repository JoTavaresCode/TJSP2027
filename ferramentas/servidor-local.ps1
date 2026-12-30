# Servidor local da plataforma TJSP Aprovação 2027.
# Serve a pasta "app" somente para este computador (http://localhost), sem internet e sem instalar nada.
# Uso: execute "Iniciar TJSP 2027.cmd" na pasta principal. Para encerrar, feche esta janela.

param([switch]$SemNavegador)  # -SemNavegador: nao abre o navegador automaticamente (uso em testes)
$ErrorActionPreference = "Stop"
$raiz = (Resolve-Path (Join-Path $PSScriptRoot "..\app")).Path
$tipos = @{
  ".html" = "text/html; charset=utf-8"; ".js" = "text/javascript; charset=utf-8"; ".css" = "text/css; charset=utf-8"
  ".json" = "application/json; charset=utf-8"; ".webmanifest" = "application/manifest+json; charset=utf-8"
  ".svg" = "image/svg+xml"; ".png" = "image/png"; ".jpg" = "image/jpeg"; ".ico" = "image/x-icon"
  ".pdf" = "application/pdf"; ".woff2" = "font/woff2"; ".txt" = "text/plain; charset=utf-8"
}

# Porta fixa (8027) para que o navegador encontre sempre os mesmos dados; tenta as seguintes se estiver ocupada.
$ouvinte = $null
foreach ($porta in 8027..8037) {
  try {
    $ouvinte = New-Object System.Net.HttpListener
    $ouvinte.Prefixes.Add("http://localhost:$porta/")
    $ouvinte.Start()
    break
  } catch {
    $ouvinte = $null
  }
}
if (-not $ouvinte) { Write-Host "Nao foi possivel abrir uma porta local (8027-8037)." -ForegroundColor Red; Read-Host "Enter para sair"; exit 1 }

$endereco = $ouvinte.Prefixes | Select-Object -First 1
if ($porta -ne 8027) {
  Write-Host "ATENCAO: a porta 8027 estava ocupada. Usando $endereco." -ForegroundColor Yellow
  Write-Host "Os dados salvos ficam ligados ao endereco; feche o outro programa e reabra para usar os dados de sempre." -ForegroundColor Yellow
}
Write-Host ""
Write-Host "  TJSP Aprovacao 2027 esta aberto em $endereco" -ForegroundColor Cyan
Write-Host "  Mantenha esta janela aberta enquanto estuda. Para encerrar, feche-a."
Write-Host ""
if (-not $SemNavegador) { Start-Process "${endereco}index.html" }

try {
  while ($ouvinte.IsListening) {
    $ctx = $ouvinte.GetContext()
    $resp = $ctx.Response
    try {
      $caminho = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart("/")
      if ($caminho -eq "") { $caminho = "index.html" }
      $arquivo = [System.IO.Path]::GetFullPath((Join-Path $raiz $caminho))
      # Impede acesso fora da pasta "app"
      if (-not $arquivo.StartsWith($raiz, [StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $arquivo -PathType Leaf)) {
        $resp.StatusCode = 404
        $bytes = [Text.Encoding]::UTF8.GetBytes("Nao encontrado")
      } else {
        $ext = [System.IO.Path]::GetExtension($arquivo).ToLowerInvariant()
        $resp.ContentType = if ($tipos.ContainsKey($ext)) { $tipos[$ext] } else { "application/octet-stream" }
        $resp.Headers.Add("Cache-Control", "no-cache")
        $bytes = [System.IO.File]::ReadAllBytes($arquivo)
      }
      $resp.ContentLength64 = $bytes.Length
      $resp.OutputStream.Write($bytes, 0, $bytes.Length)
    } catch {
      $resp.StatusCode = 500
    } finally {
      $resp.OutputStream.Close()
    }
  }
} finally {
  $ouvinte.Stop()
}
