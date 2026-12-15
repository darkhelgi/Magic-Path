# Заколдованная тропинка — удаление
$dst = Join-Path $env:LOCALAPPDATA 'ZakoldovannayaTropinka'
$name = 'Заколдованная тропинка.lnk'
Write-Host 'Сначала закройте игру.'
Write-Host 'Будут удалены игра, значки и весь прогресс игроков на этом компьютере.' -ForegroundColor Yellow
$ok = Read-Host 'Удалить? (Y/N)'
if ($ok -notmatch '^[YyДд]') { exit }
foreach ($d in @([Environment]::GetFolderPath('Desktop'), (Join-Path ([Environment]::GetFolderPath('StartMenu')) 'Programs'))) {
  Remove-Item -LiteralPath (Join-Path $d $name) -ErrorAction SilentlyContinue
  Remove-Item -LiteralPath (Join-Path $d 'Zakoldovannaya-Tropinka.lnk') -ErrorAction SilentlyContinue
}
Start-Sleep -Seconds 1
Remove-Item $dst -Recurse -Force -ErrorAction SilentlyContinue
Write-Host 'Удалено.' -ForegroundColor Green
Read-Host 'Нажмите Enter'
