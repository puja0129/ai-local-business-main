[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$csrfRes = Invoke-WebRequest -Uri "https://ai-local-business-main-dusky.vercel.app/api/auth/csrf" -WebSession $session -UseBasicParsing
$csrfJson = $csrfRes.Content | ConvertFrom-Json
$token = $csrfJson.csrfToken

Write-Host "CSRF Token: $token"

$headers = @{
    "Content-Type" = "application/x-www-form-urlencoded"
}
$body = "csrfToken=" + [System.Uri]::EscapeDataString($token)

try {
    $postRes = Invoke-WebRequest -Uri "https://ai-local-business-main-dusky.vercel.app/api/auth/signin/google" `
        -Method Post `
        -Headers $headers `
        -Body $body `
        -WebSession $session `
        -MaximumRedirection 0 `
        -UseBasicParsing `
        -ErrorAction Stop
    Write-Host "Location: $($postRes.Headers.Location)"
} catch {
    if ($_.Exception.Response) {
        $loc = $_.Exception.Response.Headers.Get("Location")
        Write-Host "Redirect Location:"
        Write-Host $loc
    } else {
        Write-Host "Error: $_"
    }
}
