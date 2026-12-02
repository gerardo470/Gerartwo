#!/usr/bin/env python3
"""Genera la narración y los tiempos por palabra (cero tokens).

Uso: python3 scripts/voz.py <carpeta-trabajo> --motor edge|kokoro|azure --voz <id> [--velocidad -4%] [--respaldo kokoro]
Lee guion.json (escenas[].narracion) y escribe voz/voz.mp3 + voz/tiempos.json.
Cada escena se sintetiza por separado: así los cortes de escena son exactos.
"""
import argparse, asyncio, json, os, re, subprocess, sys, tempfile

PAUSA = 0.22  # segundos de silencio entre escenas
MODELOS = os.path.expanduser(os.environ.get("GERARTWO_MODELOS", "~/.cache/gerartwo/modelos"))


def dur(f):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f],
                         capture_output=True, text=True, check=True).stdout.strip()
    return float(out)


def palabras_de(texto):
    return [w for w in re.findall(r"[\w’'.,%°$¿¡-]+", texto, flags=re.UNICODE) if re.search(r"\w", w)]


async def edge_escena(texto, voz, velocidad, salida):
    try:
        import edge_tts, ssl
        import edge_tts.communicate as _c
    except ImportError as e:
        raise ImportError(f"{e} (python: {sys.executable})")
    # En la nube el tráfico pasa por un proxy con su propio certificado: usa el del sistema si existe
    ca = os.environ.get("SSL_CERT_FILE") or os.environ.get("REQUESTS_CA_BUNDLE")
    if ca and os.path.exists(ca):
        _c._SSL_CTX = ssl.create_default_context(cafile=ca)
    kw = {"boundary": "WordBoundary"}
    if os.environ.get("HTTPS_PROXY"):
        kw["proxy"] = os.environ["HTTPS_PROXY"]
    com = edge_tts.Communicate(texto, voz, rate=velocidad, **kw)
    marcas = []
    with open(salida, "wb") as f:
        async for ch in com.stream():
            if ch["type"] == "audio":
                f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                ini = ch["offset"] / 1e7
                marcas.append({"t": ch["text"], "ini": round(ini, 3), "fin": round(ini + ch["duration"] / 1e7, 3)})
    return marcas


def kokoro_escena(texto, voz, velocidad, salida):
    """Kokoro no da tiempos por palabra: sintetiza por frase y reparte cada frase por número de letras."""
    try:
        from kokoro_onnx import Kokoro
        import numpy as np, soundfile as sf
    except ImportError as e:
        raise ImportError(f"{e} (python: {sys.executable})")
    k = Kokoro(os.path.join(MODELOS, "kokoro-v1.0.int8.onnx"), os.path.join(MODELOS, "voices-v1.0.bin"))
    frases = [f.strip() for f in re.split(r"(?<=[.!?…])\s+", texto) if f.strip()]
    trozos, marcas, t = [], [], 0.0
    vel = 1.0 + (float(velocidad.strip("%")) / 100 if velocidad else 0)
    for fr in frases:
        audio, sr = k.create(fr, voice=voz, speed=vel, lang="es")
        # recorta silencio de los bordes
        nz = np.where(np.abs(audio) > 0.01)[0]
        if len(nz):
            audio = audio[max(0, nz[0] - int(0.03 * sr)): nz[-1] + int(0.06 * sr)]
        d = len(audio) / sr
        ws = palabras_de(fr)
        total = sum(len(w) + 1 for w in ws) or 1
        c = t
        for w in ws:
            dw = d * (len(w) + 1) / total
            marcas.append({"t": re.sub(r"[.,]+$", "", w), "ini": round(c, 3), "fin": round(c + dw * 0.92, 3)})
            c += dw
        trozos.append(audio)
        hueco = np.zeros(int(0.12 * sr), dtype=audio.dtype)
        trozos.append(hueco)
        t += d + 0.12
    wav = salida.replace(".mp3", ".wav")
    sf.write(wav, np.concatenate(trozos), sr)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-b:a", "128k", salida], check=True)
    os.remove(wav)
    return marcas


def azure_escena(texto, voz, velocidad, salida):
    """Azure TTS (F0) por API REST. La clave la inyecta el proxy de red (no hay claves en el código).
    Sin tiempos por palabra: sintetiza por frase y reparte cada frase por número de letras (como Kokoro)."""
    from xml.sax.saxutils import escape
    region = os.environ.get("GERARTWO_AZURE_REGION", "eastus")
    url = f"https://{region}.tts.speech.microsoft.com/cognitiveservices/v1"
    frases = [f.strip() for f in re.split(r"(?<=[.!?…])\s+", texto) if f.strip()]
    partes, marcas, t = [], [], 0.0
    lang = "-".join(voz.split("-")[:2]) or "es-ES"
    for k, fr in enumerate(frases):
        ssml = (f"<speak version='1.0' xml:lang='{lang}'><voice name='{voz}'>"
                f"<prosody rate='{velocidad or '0%'}'>{escape(fr)}</prosody></voice></speak>")
        f = salida.replace(".mp3", f"-az{k}.mp3")
        subprocess.run(["curl", "-sSf", "--max-time", "60", "-X", "POST", url,
                        "-H", "Ocp-Apim-Subscription-Key: proxy-injected",
                        "-H", "Content-Type: application/ssml+xml",
                        "-H", "X-Microsoft-OutputFormat: audio-24khz-48kbitrate-mono-mp3",
                        "-H", "User-Agent: GerartwoBot", "--data-binary", ssml, "-o", f],
                       check=True, capture_output=True)
        d = dur(f)
        ws = palabras_de(fr)
        total = sum(len(w) + 1 for w in ws) or 1
        c = t
        for w in ws:
            dw = d * (len(w) + 1) / total
            marcas.append({"t": re.sub(r"[.,]+$", "", w), "ini": round(c, 3), "fin": round(c + dw * 0.92, 3)})
            c += dw
        partes.append(f)
        t += d
    lista = salida.replace(".mp3", "-az.txt")
    with open(lista, "w") as fh:
        fh.writelines(f"file '{os.path.abspath(x)}'\n" for x in partes)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lista,
                    "-b:a", "128k", salida], check=True)
    for x in partes + [lista]:
        os.remove(x)
    return marcas


def sintetizar(escenas, motor, voz, velocidad, carpeta):
    resultado = []
    for i, e in enumerate(escenas):
        f = os.path.join(carpeta, f"escena{i}.mp3")
        texto = e["narracion"].strip()
        if motor == "edge":
            marcas = asyncio.run(edge_escena(texto, voz, velocidad, f))
        elif motor == "azure":
            marcas = azure_escena(texto, voz, velocidad, f)
        else:
            marcas = kokoro_escena(texto, voz, velocidad, f)
        if not marcas:
            raise RuntimeError(f"la escena {i} no devolvió tiempos")
        resultado.append((f, marcas))
    return resultado


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("trabajo")
    ap.add_argument("--motor", default="edge")
    ap.add_argument("--voz", default="es-ES-AlvaroNeural")
    ap.add_argument("--velocidad", default="-4%")
    ap.add_argument("--respaldo", default="kokoro")
    ap.add_argument("--voz-respaldo", default="em_alex")
    a = ap.parse_args()

    guion = json.load(open(os.path.join(a.trabajo, "guion.json"), encoding="utf8"))
    carpeta = os.path.join(a.trabajo, "voz")
    os.makedirs(carpeta, exist_ok=True)
    motor, voz, aviso = a.motor, a.voz, None
    def corto(ex):
        return f"{type(ex).__name__}: {str(ex)[:220]}"
    try:
        partes = sintetizar(guion["escenas"], motor, voz, a.velocidad, carpeta)
    except Exception as ex:  # cae al respaldo de código abierto
        if not a.respaldo or a.respaldo == motor:
            print(json.dumps({"ok": False, "error": f"voz {motor}: {corto(ex)}"}, ensure_ascii=False)); sys.exit(1)
        aviso = f"{motor} falló ({corto(ex)}); se usó {a.respaldo}"
        motor, voz = a.respaldo, a.voz_respaldo
        try:
            partes = sintetizar(guion["escenas"], motor, voz, a.velocidad, carpeta)
        except Exception as ex2:
            print(json.dumps({"ok": False, "error": f"falló la voz principal y la de respaldo. Principal: {aviso}. Respaldo: {corto(ex2)}"}, ensure_ascii=False)); sys.exit(1)

    # Une escenas con una pausa corta y acumula tiempos
    escenas, lista, t = [], [], 0.0
    silencio = os.path.join(carpeta, "silencio.mp3")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono",
                    "-t", str(PAUSA), "-b:a", "128k", silencio], check=True)
    for i, (f, marcas) in enumerate(partes):
        d = dur(f)
        palabras = [{"t": m["t"], "ini": round(t + m["ini"], 3), "fin": round(t + m["fin"], 3)} for m in marcas]
        escenas.append({"inicio": round(t, 3), "fin": palabras[-1]["fin"], "palabras": palabras})
        lista.append(f)
        t += d
        if i < len(partes) - 1:
            lista.append(silencio)
            t += PAUSA
    concat = os.path.join(carpeta, "lista.txt")
    with open(concat, "w") as fh:
        fh.writelines(f"file '{os.path.abspath(x)}'\n" for x in lista)
    salida = os.path.join(carpeta, "voz.mp3")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", concat,
                    "-ar", "44100", "-ac", "1", "-b:a", "128k", salida], check=True)
    info = {"motor": motor, "voz": voz, "duracion": round(dur(salida), 3), "escenas": escenas, "aviso": aviso,
            "caracteres": sum(len(e["narracion"]) for e in guion["escenas"])}
    json.dump(info, open(os.path.join(carpeta, "tiempos.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
    print(json.dumps({"ok": True, "motor": motor, "voz": voz, "duracion": info["duracion"], "aviso": aviso}, ensure_ascii=False))


if __name__ == "__main__":
    main()
