# Optional acoustic diagnostic, not a pronunciation oracle. Run on Windows
# with the fr-FR System.Speech recognizer and ffmpeg installed. No microphone.
param([Parameter(Mandatory=$true)][string]$OutputFile)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$fr = [Globalization.CultureInfo]::GetCultureInfo('fr-FR')
$root = Split-Path -Parent $PSScriptRoot
$rows = (Get-Content -Raw -Encoding UTF8 "$root/docs/review/phase7/voice-inventory.json" | ConvertFrom-Json).files
$letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.ToCharArray()
$wave = Join-Path ([IO.Path]::GetTempPath()) (('lf-voice-{0}.wav' -f [guid]::NewGuid()))
try {
  $results = foreach ($kind in 'mot','find','match','lexicon') {
    $sr = [System.Speech.Recognition.SpeechRecognitionEngine]::new($fr)
    try {
      $grammar = [System.Speech.Recognition.GrammarBuilder]::new()
      $grammar.Culture = $fr
      $choices = [System.Speech.Recognition.Choices]::new()
      if ($kind -eq 'lexicon') {
        $files = $rows | Where-Object { $_.path -match '/atlas/(?!alphabet-)[a-z]+-mot-[0-9]+\.mp3$' }
        foreach ($f in $files) { $choices.Add($f.text.Replace([char]0x2019,[char]39)) }
      } else {
        $files = $rows | Where-Object { $_.path -match "/alphabet-$kind-[0-9]+\.mp3$" }
        foreach ($letter in $letters) { $choices.Add($letter.ToString()) }
        if ($kind -eq 'find') { $grammar.Append('Montre la lettre') }
        if ($kind -eq 'match') { $grammar.Append("Quelle minuscule correspond $([char]0xe0)") }
      }
      $grammar.Append($choices)
      $sr.LoadGrammar([System.Speech.Recognition.Grammar]::new($grammar))
      foreach ($f in $files) {
        & ffmpeg -v error -y -i ("$root/public" + $f.path) -af 'adelay=450:all=1,apad=pad_dur=0.45' -ac 1 -ar 16000 $wave
        if ($LASTEXITCODE -ne 0) { throw "Decode failed: $($f.path)" }
        $sr.SetInputToWaveFile($wave)
        $take = $sr.Recognize()
        $sr.SetInputToNull()
        $heard = [string]$take.Text
        $expected = $f.text.Replace([char]0x2019,[char]39)
        if ($kind -ne 'lexicon') {
          $i = [int]([regex]::Match($f.path,'-([0-9]+)\.mp3$').Groups[1].Value)
          $expected = $letters[$i].ToString()
          $heard = ($heard -split ' ')[-1]
        }
        [pscustomobject]@{set=$kind; path=$f.path; expected=$expected; heard=$heard; match=($heard -ceq $expected)}
      }
    } finally { $sr.Dispose() }
  }
} finally { if ([IO.File]::Exists($wave)) { [IO.File]::Delete($wave) } }
$json = [pscustomobject]@{
  instrument='Windows System.Speech fr-FR, closed choices; not a human or open-dictation review'
  input='Final installed MP3s decoded to 16 kHz mono, 450 ms meter-only padding on each side'
  files=$results
} | ConvertTo-Json -Depth 5
[IO.File]::WriteAllText($ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutputFile), $json+"`n", [Text.UTF8Encoding]::new($false))
$results | Group-Object set | ForEach-Object { "$($_.Name): $(@($_.Group | Where-Object {$_.match}).Count)/$($_.Count)" }
