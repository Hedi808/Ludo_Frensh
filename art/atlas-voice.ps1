# Only creates Phase 5 clips. Identical lines share a recording. No runtime TTS service.
param([switch]$LettersOnly,[switch]$ColoursOnly)
$ErrorActionPreference='Stop'; $root=(Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Add-Type -AssemblyName System.Speech
[Console]::OutputEncoding=New-Object Text.UTF8Encoding($false)
$lines=(& node --import tsx (Join-Path $PSScriptRoot 'atlas-lines.ts'))|ConvertFrom-Json
if($LASTEXITCODE -ne 0){throw 'Curriculum text export failed'}
$ss=New-Object System.Speech.Synthesis.SpeechSynthesizer; $ss.SelectVoice('Microsoft Hortense Desktop');$ss.Rate=-1
$out=Join-Path $root 'public/audio/atlas';[void][IO.Directory]::CreateDirectory($out)
$wav=Join-Path $env:TEMP ('lf-atlas-'+[guid]::NewGuid().ToString('n')+'.wav');$unique=@{};$catalog=[ordered]@{}
$catalogPath=Join-Path $root 'src/lib/atlasNarration.json'
if($LettersOnly -or $ColoursOnly){$previous=Get-Content $catalogPath -Raw -Encoding UTF8 | ConvertFrom-Json
  foreach($p in $previous.PSObject.Properties){$catalog[$p.Name]=$p.Value}}
try {foreach($line in $lines.PSObject.Properties){$text=$line.Value;$id=$line.Name.Substring(6)
  if($LettersOnly -and $id -notmatch '^alphabet-mot-\d+$'){continue}
  if($ColoursOnly -and $id -notlike 'couleurs-*'){continue}
  if(!$unique.ContainsKey($text)){
    $ss.SetOutputToWaveFile($wav);$ss.Speak($text);$ss.SetOutputToNull()
    & ffmpeg -v error -y -i $wav -af 'silenceremove=start_periods=1:start_threshold=-55dB,loudnorm=I=-21:TP=-3:LRA=7' -ar 24000 -ac 1 -codec:a libmp3lame -b:a 48k (Join-Path $out "$id.mp3")
    if($LASTEXITCODE -ne 0){throw "Failed to encode $id"};$unique[$text]=$id
  };$catalog[$line.Name]=@{path="/audio/atlas/$($unique[$text]).mp3";text=$text}
}}finally{$ss.Dispose();if(Test-Path $wav){Remove-Item -LiteralPath $wav}}
[IO.File]::WriteAllText($catalogPath,($catalog|ConvertTo-Json -Depth 3),(New-Object Text.UTF8Encoding($false)))
Write-Output "$($catalog.Count) replay keys; $($unique.Count) unique local French takes rendered."
