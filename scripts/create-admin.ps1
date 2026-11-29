$ErrorActionPreference = "Stop"

$email = Read-Host "Administrator email"
$name = Read-Host "Administrator display name"
$securePassword = Read-Host "Administrator password (hidden input)" -AsSecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)

try {
    $env:TP_ADMIN_EMAIL = $email
    $env:TP_ADMIN_NAME = $name
    $env:TP_ADMIN_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    npm run db:create-admin
    if ($LASTEXITCODE -ne 0) { throw "Administrator bootstrap failed." }
}
finally {
    Remove-Item Env:TP_ADMIN_EMAIL -ErrorAction SilentlyContinue
    Remove-Item Env:TP_ADMIN_NAME -ErrorAction SilentlyContinue
    Remove-Item Env:TP_ADMIN_PASSWORD -ErrorAction SilentlyContinue
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
}
