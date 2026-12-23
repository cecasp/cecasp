"""Lee las noticias de la hoja de Google del CECASP y actualiza data/noticias.json y las fotos de data/noticias/.

Si la hoja no se puede leer o le faltan columnas, no toca nada: la web conserva las últimas noticias guardadas.
Si la hoja está vacía, guarda una lista vacía y la web muestra solo el recuadro de Facebook."""
import base64, datetime as dt, io, json, os, re, sys, time, unicodedata
import requests
from PIL import Image, ImageOps

try:   # fotos HEIC de iPhone, si Drive no las pudo convertir
    from pillow_heif import register_heif_opener
    register_heif_opener()
except ImportError:
    pass

API = os.getenv("API_NOTICIAS", "https://script.google.com/macros/s/AKfycbyRFn3TsOS9m9U4CeNESvnAQyCGTpRdkZQVfUfuxCOpmX88ntduXyJPkD-xHH-uQoukjg/exec")   # programa de la hoja: apps-script/Codigo.gs
SALIDA, FOTOS = "data/noticias.json", "data/noticias"
COLUMNAS = ["fecha", "titulo", "texto", "foto", "facebook", "publicar"]
ANCHO = 1400

class HojaIlegible(Exception):
    pass

def aviso(t):
    print(f"::warning::{t}")

def simple(t):
    """Minúsculas y sin tildes, para comparar nombres de columnas y armar identificadores."""
    return "".join(c for c in unicodedata.normalize("NFD", t.strip().lower()) if unicodedata.category(c) != "Mn")

def pedir_json(params=None):
    for intento in range(3):
        try:
            r = requests.get(API, params=params, timeout=(10, 60))
            r.raise_for_status()
            return r.json()
        except (requests.RequestException, ValueError) as e:   # ValueError: Google devolvió una página en vez de datos
            error = e
            time.sleep(3 * (intento + 1))
    raise HojaIlegible(f"{type(error).__name__}: {error}")

def leer_fecha(t):
    t = t.strip()
    for f in ("%d/%m/%Y", "%d-%m-%Y", "%Y-%m-%d", "%d/%m/%y"):
        try:
            return dt.datetime.strptime(t, f).date()
        except ValueError:
            pass
    return None

def id_drive(t):
    m = re.search(r"(?:/d/|[?&]id=)([\w-]{20,})", t)
    return m.group(1) if m else None

def leer_hoja(filas):
    """Convierte las filas de la hoja (con su encabezado) en la lista de noticias marcadas para publicar, de la más reciente a la más antigua."""
    cab = [simple(c) for c in filas[0]] if filas else []
    faltan = [c for c in COLUMNAS if c not in cab]
    if faltan:
        raise HojaIlegible("no se encuentran las columnas: " + ", ".join(faltan))
    noticias, usados = [], set()
    for n, fila in enumerate(filas[1:], 2):
        d = {c: fila[cab.index(c)].strip() if cab.index(c) < len(fila) else "" for c in COLUMNAS}
        if simple(d["publicar"]) not in ("true", "verdadero", "si", "x", "1"):
            continue
        fecha = leer_fecha(d["fecha"])
        if not d["titulo"] or not fecha:
            aviso(f"Fila {n}: marcada para publicar, pero le falta el título o la fecha (día/mes/año). No se publica.")
            continue
        base = f"{fecha}-{re.sub(r'[^a-z0-9]+', '-', simple(d['titulo'])).strip('-')[:50].strip('-')}"
        ident, k = base, 2
        while ident in usados:
            ident, k = f"{base}-{k}", k + 1
        usados.add(ident)
        if d["foto"] and not id_drive(d["foto"]):
            aviso(f"Fila {n}: el enlace de la foto no es de Google Drive. Se publica sin foto.")
        noticias.append({"id": ident, "fecha": str(fecha), "titulo": d["titulo"],
                         "texto": re.sub(r"\n{2,}", "\n", d["texto"].replace("\r", "")),
                         "foto": id_drive(d["foto"]),
                         "facebook": d["facebook"] if re.match(r"https://([\w-]+\.)*(facebook\.com|fb\.watch|fb\.com)/", d["facebook"]) else ""})
    return sorted(noticias, key=lambda x: x["fecha"], reverse=True)   # con la misma fecha, respeta el orden de la hoja

def guardar_foto(ident):
    """Copia la foto de Drive a la web, en JPG y con un tamaño adecuado. Devuelve su ruta, o None si no se pudo."""
    ruta = f"{FOTOS}/{ident}.jpg"
    if os.path.exists(ruta):
        return ruta
    try:
        r = pedir_json({"foto": ident})
        if "datos" not in r:
            raise ValueError(r.get("error", "sin datos"))
        im = ImageOps.exif_transpose(Image.open(io.BytesIO(base64.b64decode(r["datos"])))).convert("RGB")
        im.thumbnail((ANCHO, ANCHO))
        os.makedirs(FOTOS, exist_ok=True)
        im.save(ruta, quality=82, optimize=True, progressive=True)
        return ruta
    except Exception as e:
        print(f"Foto {ident}: {type(e).__name__}: {e}")
    aviso(f"No se pudo copiar la foto {ident}: revisa que esté en la carpeta «Noticias web CECASP». Se publica sin foto.")
    return None

def main():
    try:
        r = pedir_json()
        if "filas" not in r:
            raise HojaIlegible(r.get("error", "respuesta inesperada"))
        noticias = leer_hoja(r["filas"])
    except HojaIlegible as e:
        print(f"::error::No se pudo leer la hoja: {e}. La web conserva las noticias que ya tenía.")
        return 1
    for n in noticias:
        n["foto"] = guardar_foto(n["foto"]) if n["foto"] else None
    en_uso = {os.path.basename(n["foto"]) for n in noticias if n["foto"]}
    for f in os.listdir(FOTOS) if os.path.isdir(FOTOS) else []:
        if f not in en_uso:
            os.remove(f"{FOTOS}/{f}")
    with open(SALIDA, "w", encoding="utf-8") as f:
        json.dump({"noticias": noticias}, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(f"{len(noticias)} noticias publicadas")
    return 0

if __name__ == "__main__":
    sys.exit(main())
