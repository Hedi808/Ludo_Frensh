# Temporary studio voice: local synthetic French, replaceable clip by clip.
# On Windows with French desktop speech + ffmpeg: powershell -File art/voice.ps1
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voice = $synth.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -eq 'fr-FR' } | Select-Object -First 1
if (-not $voice) { throw 'Install a French (France) desktop speech voice first.' }
$synth.SelectVoice($voice.VoiceInfo.Name)
$synth.Rate = -1
$out = Join-Path $PSScriptRoot '../public/audio'
New-Item -ItemType Directory -Path $out -Force | Out-Null
$temp = [IO.Path]::Combine([IO.Path]::GetTempPath(), 'ludofrench-' + [Guid]::NewGuid().ToString() + '.wav')
# Explicit Unicode code points keep French accents intact in Windows PowerShell 5.
$clips = @{ 'rouge' = 'Rouge.'; 'bleu' = 'Bleu.'; 'jaune' = 'Jaune.'; 'vert' = 'Vert.'; 'intro' = "Bonjour ! D$([char]0xE9)couvrons les couleurs avec Ludo !"; 'bravo' = 'Bravo les artistes !'; 'again' = 'Regardons encore.'; 'yes' = 'Oui, bravo !' }
foreach ($word in @('rouge','bleu','jaune','vert')) { $clips["find-$word"] = "O$([char]0xF9) est le $word ?" }
try {
  foreach ($clip in $clips.GetEnumerator()) {
    $synth.SetOutputToWaveFile($temp); $synth.Speak($clip.Value); $synth.SetOutputToNull()
    ffmpeg -hide_banner -loglevel error -y -i $temp -af 'silenceremove=start_periods=1:start_threshold=-55dB,apad=pad_dur=0.08' -ar 44100 -ac 1 -codec:a libmp3lame -q:a 3 (Join-Path $out ($clip.Key + '.mp3'))
    if ($LASTEXITCODE -ne 0) { throw "Encoding failed for $($clip.Key)" }
  }
} finally { $synth.Dispose(); Remove-Item $temp -ErrorAction SilentlyContinue }
Write-Output "Rendered $($clips.Count) French clips with $($voice.VoiceInfo.Name)."
