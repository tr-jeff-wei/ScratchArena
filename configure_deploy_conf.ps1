param(
    [Parameter(Mandatory = $true)]
    [ValidateSet("Set", "Erase")]
    [string]$Mode
)

$ErrorActionPreference = "Stop"

if ($Mode -eq "Set") {
    $spreadsheetId = $env:SA_SPREADSHEET_ID
    $appsScriptUrl = $env:SA_APPS_SCRIPT_URL
    if ($spreadsheetId -notmatch '^[A-Za-z0-9_-]+$') {
        throw "Spreadsheet ID format is invalid."
    }
    if ($appsScriptUrl -notmatch '^https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec$') {
        throw "Apps Script URL must be a deployed Google web app URL ending in /exec."
    }
} else {
    $spreadsheetId = "REPLACE_WITH_YOUR_GOOGLE_SHEET_ID"
    $appsScriptUrl = "https://example.invalid/REPLACE_WITH_YOUR_DEPLOYMENT_ID"
}

$targets = @(
    @{
        Path = Join-Path $PSScriptRoot "Website\google-apps-script\Code.gs"
        Pattern = '(?m)^(?<prefix>const SPREADSHEET_ID = ")(?<value>[^"]*)(?<suffix>";\r?)$'
        Value = $spreadsheetId
    },
    @{
        Path = Join-Path $PSScriptRoot "Website\js\googleSheetsConfig.js"
        Pattern = '(?m)^(?<prefix>const SA_GOOGLE_APPS_SCRIPT_URL = ")(?<value>[^"]*)(?<suffix>";\r?)$'
        Value = $appsScriptUrl
    },
    @{
        Path = Join-Path $PSScriptRoot "extensions\scratch-arena\inject.js"
        Pattern = "(?m)^(?<prefix>[ `t]*const GOOGLE_APPS_SCRIPT_URL = ')(?<value>[^']*)(?<suffix>';`r?)$"
        Value = $appsScriptUrl
    }
)

foreach ($target in $targets) {
    if (-not (Test-Path -LiteralPath $target.Path -PathType Leaf)) {
        throw "Configuration file not found: $($target.Path)"
    }

    $target.Text = [IO.File]::ReadAllText($target.Path)
    $target.Regex = [regex]::new($target.Pattern)
    if ($target.Regex.Matches($target.Text).Count -ne 1) {
        throw "Expected exactly one setting in $($target.Path)"
    }
}

foreach ($target in $targets) {
    $replacement = '${prefix}' + $target.Value + '${suffix}'
    $updated = $target.Regex.Replace($target.Text, $replacement, 1)
    [IO.File]::WriteAllText(
        $target.Path,
        $updated,
        (New-Object System.Text.UTF8Encoding($false))
    )
}

if ($Mode -eq "Set") {
    Write-Output "Deployment settings updated."
} else {
    Write-Output "Deployment settings replaced with non-production placeholders."
}
