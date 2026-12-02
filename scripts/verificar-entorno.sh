#!/usr/bin/env bash
# Comprueba (e instala si falta) lo necesario para producir. Mensajes en español sencillo.
# Uso: bash scripts/verificar-entorno.sh   → última línea: JSON {"ok":true|false,...}
cd "$(dirname "$0")/.." || exit 1
problemas=()
command -v node >/dev/null || problemas+=("Falta Node.js en el entorno")
command -v ffmpeg >/dev/null || { (apt-get install -y -qq ffmpeg >/dev/null 2>&1) || problemas+=("Falta FFmpeg y no se pudo instalar"); }
[ -d node_modules/hyperframes ] || npm ci --no-audit --no-fund --silent >/dev/null 2>&1 || npm install --no-audit --no-fund --silent >/dev/null 2>&1 || problemas+=("No se pudieron instalar las dependencias de Node (npm)")
# Python: SIEMPRE el mismo intérprete (python3) para comprobar e instalar, y se vuelve a comprobar.
voz_ok() { python3 -c "import edge_tts, kokoro_onnx, soundfile" >/dev/null 2>&1; }
asegurar_voz() {
  voz_ok && return 0
  python3 -m pip --version >/dev/null 2>&1 || python3 -m ensurepip --upgrade -q >/dev/null 2>&1
  python3 -m pip install -q --break-system-packages edge-tts==7.3.1 kokoro-onnx soundfile >/dev/null 2>&1 \
    || python3 -m pip install -q --user --break-system-packages edge-tts==7.3.1 kokoro-onnx soundfile >/dev/null 2>&1
  voz_ok
}
asegurar_voz || problemas+=("Faltan los módulos de voz de Python (edge-tts, kokoro-onnx) para $(command -v python3): no se pudieron instalar")
M="${GERARTWO_MODELOS:-$HOME/.cache/gerartwo/modelos}"; mkdir -p "$M"
for f in kokoro-v1.0.int8.onnx voices-v1.0.bin; do
  [ -s "$M/$f" ] || curl -sSfL --max-time 300 -o "$M/$f" "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f" || problemas+=("No se pudo descargar el modelo de voz de respaldo ($f)")
done
curl -s -o /dev/null --max-time 20 -w "%{http_code}" "https://images-api.nasa.gov/search?q=moon&page_size=1" | grep -q 200 || problemas+=("No hay acceso a images-api.nasa.gov (revisa la lista de dominios del entorno)")
node -e "require('playwright')" 2>/dev/null || problemas+=("Aviso: Playwright no está; las portadas usarán un fotograma del vídeo")
if [ ${#problemas[@]} -eq 0 ]; then echo '{"ok":true}'; else
  printf '%s\n' "${problemas[@]}" | python3 -c 'import sys,json; p=[l.strip() for l in sys.stdin if l.strip()]; print(json.dumps({"ok": all(x.startswith("Aviso") for x in p), "problemas": p}, ensure_ascii=False))'
fi
