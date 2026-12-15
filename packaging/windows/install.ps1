# Заколдованная тропинка {VERSION} — установка для Windows 11
$ErrorActionPreference = 'Stop'
$src = Split-Path -Parent $MyInvocation.MyCommand.Path
$dst = Join-Path $env:LOCALAPPDATA 'ZakoldovannayaTropinka'
try {
  New-Item -ItemType Directory -Force -Path $dst | Out-Null
  # the script lies in the game folder next to the game file
  Copy-Item (Join-Path $src 'zakoldovannaya-tropinka.html') $dst -Force
  Copy-Item (Join-Path $src 'tropinka.ico') $dst -Force

  # Microsoft Edge есть в каждой Windows 11: игра открывается в нём как отдельное окно-приложение
  $edge = $null
  foreach ($k in @('HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe', 'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe')) {
    if (-not $edge -and (Test-Path $k)) { $edge = (Get-Item $k).GetValue('') }
  }
  foreach ($p in @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe")) {
    if (-not $edge -and (Test-Path $p)) { $edge = $p }
  }
  if (-not $edge) { throw 'Не найден браузер Microsoft Edge.' }

  $url  = ([uri](Join-Path $dst 'zakoldovannaya-tropinka.html')).AbsoluteUri
  $prof = Join-Path $dst 'profile'
  $arg  = "--app=`"$url`" --start-fullscreen --user-data-dir=`"$prof`" --no-first-run --no-default-browser-check " +
          "--disable-features=Translate,msEdgeTranslate,msUndersideButton,msHubApps --autoplay-policy=no-user-gesture-required"

  $sh = New-Object -ComObject WScript.Shell
  $name = 'Заколдованная тропинка.lnk'
  $dirs = @([Environment]::GetFolderPath('Desktop'), (Join-Path ([Environment]::GetFolderPath('StartMenu')) 'Programs'))
  foreach ($d in $dirs) {
    # WScript.Shell saves a shortcut only under a name in the system code page: on a Hebrew or English Windows
    # a Russian name fails. So the shortcut is saved under a Latin name and then renamed by PowerShell.
    $tmp = Join-Path $d 'Zakoldovannaya-Tropinka.lnk'
    $l = $sh.CreateShortcut($tmp)
    $l.TargetPath = $edge; $l.Arguments = $arg; $l.WorkingDirectory = $dst
    $l.IconLocation = (Join-Path $dst 'tropinka.ico') + ',0'; $l.Description = 'Zakoldovannaya Tropinka'
    $l.Save()
    $fin = Join-Path $d $name
    if (Test-Path -LiteralPath $fin) { Remove-Item -LiteralPath $fin -Force }
    Rename-Item -LiteralPath $tmp -NewName $name
  }
  Write-Host ''
  Write-Host 'Готово! На рабочем столе и в меню «Пуск» появился значок «Заколдованная тропинка».' -ForegroundColor Green
  Write-Host 'Игра запускается на весь экран. Выйти: кнопка «Выйти» в игре (или Alt+F4).'
  Write-Host ''
  $go = Read-Host 'Запустить игру сейчас? (Y/N)'
  if ($go -match '^[YyДд]') { Start-Process -FilePath $edge -ArgumentList $arg }
} catch {
  Write-Host ''
  Write-Host ('Не получилось: ' + $_.Exception.Message) -ForegroundColor Red
  Read-Host 'Нажмите Enter'
}
