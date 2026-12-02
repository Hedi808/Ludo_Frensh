# Offline. Only writes the new takes and catalogue, never the original MP3s.
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$root=(Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$lines=Get-Content (Join-Path $PSScriptRoot 'voice-lines.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$ss=New-Object System.Speech.Synthesis.SpeechSynthesizer
$ss.SelectVoice('Microsoft Hortense Desktop'); $ss.Rate=-1
$wav=Join-Path $env:TEMP ('lf-reading-'+[guid]::NewGuid().ToString('n')+'.wav')
$out=Join-Path $root 'public/audio/directed'; [void][IO.Directory]::CreateDirectory($out)
$catalog=[ordered]@{}
function Duration($file){$d=(& ffprobe -v error -show_entries format=duration -of default=nk=1:nw=1 $file);if($LASTEXITCODE -ne 0){throw 'Audio inspection failed'};return [math]::Round([double]::Parse($d,[Globalization.CultureInfo]::InvariantCulture),3)}
try{foreach($l in $lines){
  $id=$l.id; $url="/audio/$id.mp3"; $fallback=$null
  if($null -ne $l.fallbackText){
    $prompt=New-Object System.Speech.Synthesis.PromptBuilder([Globalization.CultureInfo]::GetCultureInfo('fr-FR'))
    for($i=0;$i -lt $l.parts.Count;$i++){if($i){$prompt.AppendBreak([TimeSpan]::FromMilliseconds($l.gapMs))};$prompt.AppendText($l.parts[$i])}
    $ss.SetOutputToWaveFile($wav);$ss.Speak($prompt);$ss.SetOutputToNull()
    $fallback=@{path=$url;text=$l.fallbackText;duration=Duration (Join-Path $root "public$url")};$url="/audio/directed/$id.mp3"
    & ffmpeg -v error -y -i $wav -af 'loudnorm=I=-21:TP=-3:LRA=7' -ar 44100 -ac 1 -codec:a libmp3lame -q:a 4 (Join-Path $root "public$url");if($LASTEXITCODE -ne 0){throw 'Encoding failed'}
  }
  $catalog[$id]=[ordered]@{id=$id;text=($l.parts -join ' ');path=$url;duration=Duration (Join-Path $root "public$url");source='Microsoft Hortense Desktop (fr-FR)';rights='System voice; distribution terms require review before commercial release.';context=$l.context;fallback=$fallback}
}}finally{$ss.Dispose();if(Test-Path $wav){Remove-Item -LiteralPath $wav}}
[IO.File]::WriteAllText((Join-Path $root 'src/lib/narration.json'),(($catalog|ConvertTo-Json -Depth 5)+[Environment]::NewLine),(New-Object Text.UTF8Encoding($false)))
