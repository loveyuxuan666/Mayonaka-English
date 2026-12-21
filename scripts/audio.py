"""Prepare the known lesson clips before packaging. Only listed IDs are copied."""
import json
import re
import shutil
import subprocess
import sys
import wave
from pathlib import Path

clips = json.loads(Path("scripts/speech.json").read_text(encoding="utf8"))
if len(clips) != 5941 or any(not re.fullmatch("[a-z0-9_]+", k) for k in clips):
    raise ValueError("Invalid speech manifest")
out = Path("app/audio")
out.mkdir(parents=True, exist_ok=True)
expected = {key + ".mp3" for key in clips}
if {p.name for p in out.iterdir()} - expected:
    raise ValueError("Unknown files in app/audio. Keep only the listed lesson clips here.")
if len(sys.argv) > 1:
    source = Path(sys.argv[1]).resolve(strict=True)
    for filename in expected:
        if source != out.resolve():
            shutil.copyfile(source / filename, out / filename)
elif not all((out / filename).exists() for filename in expected):
    import lameenc
    with subprocess.Popen(["pwsh", "-NoProfile", "-File", "scripts/voice.ps1"], stdout=subprocess.PIPE, text=True) as proc:
        for i, line in enumerate(proc.stdout):
            key = line.strip()
            if key not in clips:
                raise ValueError("Unknown clip ID")
            path = Path("tmp") / (key + ".wav")
            with wave.open(str(path)) as w:
                encoder = lameenc.Encoder()
                encoder.set_in_sample_rate(w.getframerate())
                encoder.set_channels(w.getnchannels())
                encoder.set_bit_rate(48 if key.startswith("q") else 32)
                encoder.set_quality(5)
                data = encoder.encode(w.readframes(w.getnframes())) + encoder.flush()
                temp = Path("tmp") / (key + ".mp3")
                temp.write_bytes(data)
                temp.replace(out / temp.name)
            path.unlink()
            if not i % 250:
                print("Generated", i + 1, flush=True)
        if proc.wait():
            raise RuntimeError("Speech synthesis failed")
for filename in expected:
    if (out / filename).stat().st_size < 100:
        raise ValueError("Missing or empty audio: " + filename)
print("Verified", len(expected), "lesson clips")
