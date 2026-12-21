$ErrorActionPreference="Stop"
Set-Location $PSScriptRoot
$code=(Get-Content model.js,engine.js,plan.js,app.js,io.js) -join "`n"
(Get-Content page.html -Raw).Replace("/*CODE*/",$code) | Set-Content -Encoding utf8 TempleGuide.html
