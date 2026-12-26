#!/usr/bin/env python3
"""Renders the game's original background music (chiptune loops) to OGG and MP3.

Usage: python3 tools/make_music.py [output_dir]      Needs numpy and ffmpeg.

Melodies are written one string per bar as "note:eighths"; r is a rest.
Notes are mixed into a circular buffer, so tails and echo wrap around and the loop has no seam.
"""
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np

RATE = 32000
NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
TARGET_RMS = 0.13
PEAK = 0.89

TRACKS = {
    # Bright and bouncy, G major
    'music_grass': dict(
        bpm=132, lead='pulse', lead_gain=0.30, bass='bounce', arp_gain=0.09, drums='pop', echo=0.18,
        chords='G D Em C G D C D Em Bm C G Am C D D',
        melody=[
            'B4:1 D5:1 G5:2 F#5:1 D5:1 B4:2', 'A4:1 D5:1 F#5:2 E5:1 D5:1 A4:2',
            'G4:1 B4:1 E5:2 D5:1 B4:1 G4:2', 'C5:1 E5:1 G5:2 E5:2 r:2',
            'B4:1 D5:1 G5:2 A5:1 G5:1 D5:2', 'F#5:2 E5:1 D5:1 A4:2 D5:2',
            'E5:2 D5:1 C5:1 G4:2 C5:2', 'D5:3 E5:1 F#5:4',
            'G5:3 F#5:1 E5:2 B4:2', 'F#5:3 E5:1 D5:2 B4:2',
            'E5:3 D5:1 C5:2 E5:2', 'D5:4 B4:2 D5:2',
            'C5:1 D5:1 E5:2 A5:2 E5:2', 'G5:2 E5:1 D5:1 C5:2 E5:2',
            'F#5:2 A5:2 F#5:1 E5:1 D5:2', 'A4:2 D5:2 F#5:2 r:2',
        ]),
    # Quiet and echoing, A minor
    'music_cave': dict(
        bpm=96, lead='soft', lead_gain=0.34, bass='slow', arp_gain=0.10, drums='drip', echo=0.42,
        chords='Am Am F E Am Dm E Am F G Am Am Dm Am E E',
        melody=[
            'A4:3 C5:1 E5:4', 'r:2 D5:1 C5:1 B4:2 A4:2', 'C5:3 A4:1 F4:4', 'G#4:3 B4:1 E4:4',
            'A4:3 C5:1 E5:4', 'F5:2 E5:1 D5:1 A4:4', 'G#4:2 B4:2 E5:2 D5:2', 'C5:2 B4:2 A4:4',
            'A4:2 C5:2 F5:4', 'G5:2 F5:1 D5:1 B4:4', 'E5:3 D5:1 C5:2 A4:2', 'r:4 E4:2 A4:2',
            'D5:3 E5:1 F5:4', 'E5:2 C5:2 A4:4', 'B4:3 C5:1 B4:2 G#4:2', 'E4:4 r:4',
        ]),
    # Winding eastern scale on D
    'music_desert': dict(
        bpm=112, lead='pulse', lead_gain=0.27, bass='bounce', arp_gain=0.08, drums='sand', echo=0.24,
        chords='D D Eb D Gm Cm Eb D Gm Gm D D Cm Eb D D',
        melody=[
            'D5:2 Eb5:1 D5:1 C5:1 D5:1 A4:2', 'F#5:2 G5:1 F#5:1 Eb5:1 D5:1 D5:2',
            'G5:2 F#5:1 G5:1 Bb5:2 G5:2', 'F#5:1 Eb5:1 D5:2 A4:4',
            'Bb4:2 D5:1 G5:1 F#5:1 G5:1 D5:2', 'Eb5:2 D5:1 C5:1 G4:4',
            'Bb4:1 D5:1 Eb5:2 G5:1 F#5:1 Eb5:2', 'D5:3 C5:1 D5:4',
            'G5:3 A5:1 Bb5:2 A5:2', 'G5:1 F#5:1 G5:2 D5:4',
            'A5:3 G5:1 F#5:2 Eb5:2', 'D5:1 Eb5:1 F#5:2 A5:4',
            'G5:2 Eb5:1 D5:1 C5:2 Eb5:2', 'G5:1 F#5:1 Eb5:1 D5:1 Bb4:2 Eb5:2',
            'F#5:2 Eb5:1 D5:1 C5:1 D5:1 Eb5:2', 'D5:4 r:4',
        ]),
    # Light and bell-like, F major
    'music_snow': dict(
        bpm=120, lead='bell', lead_gain=0.34, bass='slow', arp_gain=0.11, drums='sleigh', echo=0.34,
        chords='F C Dm Bb F Am Bb C Dm Am Bb F Gm Bb C C',
        melody=[
            'A5:2 F5:1 A5:1 C6:2 A5:2', 'G5:2 E5:1 G5:1 C5:4', 'F5:2 A5:1 F5:1 D5:2 F5:2', 'D5:1 F5:1 Bb5:2 F5:4',
            'A5:2 F5:1 A5:1 C6:2 A5:2', 'E5:2 A5:1 C6:1 E5:4', 'D5:2 F5:1 Bb5:1 A5:2 G5:2', 'E5:2 G5:2 C5:4',
            'F5:3 E5:1 D5:2 A4:2', 'E5:3 D5:1 C5:2 A4:2', 'D5:3 F5:1 Bb5:2 F5:2', 'A5:4 F5:2 C5:2',
            'G5:2 Bb5:1 G5:1 D5:2 G5:2', 'F5:2 D5:1 F5:1 Bb5:4', 'G5:1 E5:1 C5:1 E5:1 G5:2 C6:2', 'Bb5:2 G5:2 E5:2 r:2',
        ]),
    # Stern march, D minor
    'music_castle': dict(
        bpm=116, lead='pulse', lead_gain=0.26, bass='march', arp_gain=0.08, drums='march', echo=0.25,
        chords='Dm Bb Gm A Dm C Bb A Gm Dm Bb F Gm Bb A A',
        melody=[
            'D5:3 E5:1 F5:2 D5:2', 'Bb4:3 D5:1 F5:4', 'G5:2 F5:1 E5:1 D5:2 Bb4:2', 'A4:2 C#5:2 E5:4',
            'F5:3 E5:1 D5:2 A4:2', 'E5:3 D5:1 C5:2 G4:2', 'D5:2 F5:2 Bb5:2 F5:2', 'E5:2 C#5:2 A4:4',
            'G4:2 Bb4:2 D5:4', 'F5:2 E5:1 D5:1 A4:4', 'Bb4:2 D5:2 F5:4', 'C5:2 A4:2 F4:4',
            'G5:3 F5:1 D5:2 Bb4:2', 'F5:3 D5:1 Bb4:4', 'A4:1 C#5:1 E5:2 G5:2 E5:2', 'C#5:4 r:4',
        ]),
    # Fast and tense, E minor
    'music_boss': dict(
        bpm=164, lead='pulse', lead_gain=0.27, bass='drive', arp_gain=0.08, drums='rock', echo=0.12,
        chords='Em Em C D Em G B B Am Em C B Am C B B',
        melody=[
            'E5:1 E5:1 r:1 G5:1 F#5:1 E5:1 D5:2', 'E5:1 E5:1 r:1 B4:1 D5:1 E5:1 B4:2',
            'C5:1 E5:1 G5:2 E5:1 G5:1 C5:2', 'D5:1 F#5:1 A5:2 F#5:1 E5:1 D5:2',
            'E5:1 E5:1 r:1 G5:1 F#5:1 E5:1 D5:2', 'B4:1 D5:1 G5:2 D5:1 B4:1 G4:2',
            'D#5:2 F#5:2 B5:2 A5:2', 'F#5:2 D#5:2 B4:4',
            'C5:1 E5:1 A5:2 G5:1 E5:1 C5:2', 'B4:1 E5:1 G5:2 F#5:1 E5:1 B4:2',
            'G5:2 E5:1 C5:1 G4:2 C5:2', 'F#5:2 D#5:1 B4:1 F#4:2 B4:2',
            'A5:3 G5:1 E5:2 C5:2', 'G5:3 F#5:1 E5:2 C5:2',
            'D#5:1 F#5:1 B4:1 D#5:1 F#5:1 A5:1 F#5:1 D#5:1', 'B4:2 F#5:2 B5:2 r:2',
        ]),
}

# Bass patterns: (start eighth, length, semitones above the root)
BASS = {
    'bounce': [(0, 1.5, 0), (2, 1, 7), (4, 1.5, 0), (6, 1, 7)],
    'slow': [(0, 3.5, 0), (4, 3.5, 7)],
    'march': [(0, 1.5, 0), (2, 1, 0), (3, 1, 0), (4, 1.5, 7), (6, 1.5, 0)],
    'drive': [(i, 0.8, 12 if i in (3, 6) else 0) for i in range(8)],
}
# Drum patterns per eighth: k = kick, s = snare, h = hat, . = nothing
DRUMS = {'pop': 'khshkhsh', 'drip': 'h....h..', 'march': 'k.hkk.ss', 'rock': 'khshkksh',
         'sand': 'k.hkh.sh', 'sleigh': 'h.hhh.hh'}


def midi(note):
    semitone = NAMES[note[0]] + note.count('#') - note[1:].count('b')
    return 12 * (int(note[-1]) + 1) + semitone


def chord_notes(name):
    root = NAMES[name[0]] - (1 if 'b' in name else 0)
    return root, [0, 3 if name.endswith('m') else 4, 7]


def tone(pitch, seconds, kind):
    n = int(RATE * seconds)
    t = np.arange(n) / RATE
    freq = 440 * 2 ** ((pitch - 69) / 12)
    phase = 2 * np.pi * freq * t
    if kind == 'pulse':  # gentle vibrato on the lead
        phase += 0.15 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(t * 4, 1)
    out = np.zeros(n)
    # Harmonics stop below 9 kHz, which avoids aliasing and harshness
    for k in range(1, int(min(24, 9000 / freq)) + 1):
        if kind == 'pulse':
            amp = np.sin(np.pi * k * 0.25) / k / (1 + k / 10)
        else:  # triangle
            amp = 0 if k % 2 == 0 else (-1) ** ((k - 1) // 2) / k ** 2
        out += amp * np.sin(k * phase)
    attack = np.minimum(t / 0.006, 1)
    release = np.minimum((seconds - t) / 0.03, 1)
    decay = {'pulse': 1.6, 'triangle': 0.8, 'soft': 1.8, 'pluck': 9, 'bell': 4}.get(kind, 2)
    return out * attack * np.clip(release, 0, 1) * np.exp(-decay * t)


def drum(kind, rng):
    n = int(RATE * {'k': 0.16, 's': 0.13, 'h': 0.04}[kind])
    t = np.arange(n) / RATE
    noise = rng.uniform(-1, 1, n)
    if kind == 'k':
        return 0.55 * np.sin(2 * np.pi * (50 * t + 5.5 * (1 - np.exp(-22 * t)))) * np.exp(-20 * t)
    if kind == 's':
        return (0.20 * noise + 0.12 * np.sin(2 * np.pi * 190 * t)) * np.exp(-28 * t)
    return 0.07 * np.diff(noise, prepend=0) * np.exp(-90 * t)


def render(track):
    chords = track['chords'].split()
    eighth = 30 / track['bpm']
    total = round(len(chords) * 8 * eighth * RATE)
    mix, wet = np.zeros(total), np.zeros(total)
    rng = np.random.default_rng(7)

    def put(buffer, start, sound, gain):
        index = (round(start * eighth * RATE) + np.arange(len(sound))) % total
        np.add.at(buffer, index, sound * gain)

    for bar, (name, line) in enumerate(zip(chords, track['melody'], strict=True)):
        root, shape = chord_notes(name)
        position = 0
        for item in line.split():
            note, length = item.split(':')
            if note != 'r':
                put(wet, bar * 8 + position, tone(midi(note), int(length) * eighth * 0.94, track['lead']),
                    track['lead_gain'] * (1.7 if track['lead'] in ('soft', 'bell') else 1))
            position += int(length)
        assert position == 8, f'bar {bar + 1} has {position} eighths: {line}'

        bass_root = 36 + root if root >= 4 else 48 + root
        for start, length, up in BASS[track['bass']]:
            put(mix, bar * 8 + start, tone(bass_root + up, length * eighth, 'triangle'), 0.42)
        for i in range(8):
            pitch = 60 + root + shape[(0, 1, 2, 1)[i % 4]] - (12 if root > 7 else 0)
            put(wet, bar * 8 + i, tone(pitch, eighth * 1.5, 'pluck'), track['arp_gain'] * 2)
        for i, hit in enumerate(DRUMS[track['drums']]):
            if hit != '.':
                put(mix, bar * 8 + i, drum(hit, rng), 1)

    # Echo wraps around the loop as well
    delay = round(3 * eighth * RATE)
    mix += wet + track['echo'] * np.roll(wet, delay) + track['echo'] ** 2 * np.roll(wet, 2 * delay)
    mix *= TARGET_RMS / np.sqrt(np.mean(mix ** 2))
    return np.tanh(mix / PEAK) * PEAK


def rumble():
    # Rolling stone: low noise in waves, fading at both ends
    n = int(RATE * 1.5)
    t = np.arange(n) / RATE
    noise = np.random.default_rng(3).uniform(-1, 1, n)
    spectrum = np.fft.rfft(noise)
    freq = np.fft.rfftfreq(n, 1 / RATE)
    spectrum *= (freq > 35) / (1 + (freq / 130) ** 3)
    low = np.fft.irfft(spectrum, n)
    low *= (0.65 + 0.35 * np.sin(2 * np.pi * 5 * t)) * np.sin(np.pi * t / 1.5) ** 0.7
    return low / np.abs(low).max() * 0.8


def main():
    default = Path(__file__).resolve().parent.parent / 'frontend/public/assets/audio'
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else default
    sounds = {name: (lambda track=track: render(track)) for name, track in TRACKS.items()}
    sounds['rumble'] = rumble
    for name, make in sounds.items():
        audio = make()
        with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
            with wave.open(tmp.name, 'wb') as f:
                f.setnchannels(1)
                f.setsampwidth(2)
                f.setframerate(RATE)
                f.writeframes((audio * 32767).astype('<i2').tobytes())
            for ext, codec in (('ogg', ['libvorbis', '-q:a', '3']), ('mp3', ['libmp3lame', '-b:a', '80k'])):
                subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', tmp.name, '-c:a', *codec,
                                str(out / f'{name}.{ext}')], check=True)
        print(f'{name}: {len(audio) / RATE:.1f}s peak {np.abs(audio).max():.2f}')


if __name__ == '__main__':
    main()
