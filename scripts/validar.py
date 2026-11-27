from pathlib import Path
import json

root = Path(__file__).resolve().parents[1]
required = ["compose.yaml", ".env.example", "versiones.json", "README.md"]
for name in required:
    if not (root / name).is_file():
        raise SystemExit(f"Falta {name}")
versions = json.loads((root / "versiones.json").read_text())
if len(versions["repositorios"]) != 6:
    raise SystemExit("Se requieren cinco servicios y un frontend")
for line in (root / ".env.example").read_text().splitlines():
    if line and not line.startswith("#") and "=" not in line:
        raise SystemExit("Configuración inválida")
print("Estructura, configuración y manifiesto de versiones válidos")
