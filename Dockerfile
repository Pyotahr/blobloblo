FROM python:3.14-alpine
WORKDIR /workspace
COPY scripts ./scripts
COPY compose.yaml .env.example versiones.json README.md ./
USER 65532:65532
CMD ["python3", "scripts/validar.py"]
