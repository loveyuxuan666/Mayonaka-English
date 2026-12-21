$ErrorActionPreference = 'Stop'
$voice = New-Object -ComObject SAPI.SpVoice
$english = $voice.GetVoices('Language=409')
if (!$english.Count) {throw '请在 Windows 安装英语（美国）语音包，或用 -AudioSource 指定已有的练习音频目录。'}
$voice.Voice = $english.Item(0)
$items = Get-Content -LiteralPath scripts/speech.json -Raw | ConvertFrom-Json -AsHashtable
foreach ($entry in $items.GetEnumerator()) {
  $key = $entry.Key
  if ($key -notmatch '^[a-z0-9_]+$') {throw 'Invalid clip ID'}
  if (Test-Path -LiteralPath "app/audio/$key.mp3") {continue}
  $voice.Rate = if ($key.StartsWith('q')) {0} else {-1}
  $stream = New-Object -ComObject SAPI.SpFileStream
  $stream.Open("$pwd\tmp\$key.wav",3,$false)
  try {
    $voice.AudioOutputStream = $stream
    $null = $voice.Speak($entry.Value,16)
  } finally {$stream.Close()}
  Write-Output $key
}
