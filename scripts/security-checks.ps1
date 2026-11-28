param(
  [Parameter(Mandatory = $true)]
  [string]$BaseUrl
)

$BaseUrl = $BaseUrl.TrimEnd('/')

Write-Host "1) Public health check"
curl.exe -i "$BaseUrl/api/health"

Write-Host "`n2) Request without a token (expected 401)"
curl.exe -i "$BaseUrl/api/capsules"

Write-Host "`n3) Request with an invalid token (expected 401)"
curl.exe -i -H "Cookie: token=fake-token-123" "$BaseUrl/api/capsules"
