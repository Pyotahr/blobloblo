# Activar Sonar

La etapa está preparada y falla con un mensaje explícito si no está configurada; no representa un análisis aprobado. Los demás controles se ejecutan independientemente.

1. Crear el proyecto en una instancia SonarQube accesible desde el ejecutor, o en SonarQube Cloud según su plan para repositorios privados.
2. En Settings → Secrets and variables → Actions de ESTE repositorio, agregar el secreto `SONAR_TOKEN` con un token autorizado para el proyecto. No ponerlo en archivos ni en el frontend.
3. Agregar las variables `SONAR_HOST_URL` y `SONAR_PROJECT_KEY`. Para Cloud agregar también `SONAR_ORGANIZATION` y, si corresponde, `SONAR_REGION` (`us` o `au`; vacío utiliza la región predeterminada).
4. Ejecutar el workflow. Se espera el Quality Gate: un resultado rechazado o timeout falla la etapa.

Para mantener costo cero se puede usar SonarQube Community Build en infraestructura docente, fuera del Compose del marketplace. No se ha creado un servidor ni contratado un plan. Revisar las capacidades de ramas/PR del servidor: con Community Build o un plan sin análisis de PR, ejecutar Sonar solo en main; ajustar el alcance antes de exigirlo en PR.

En esta base Sonar se ejecuta en push a main y ejecución manual; en pull requests queda omitido explícitamente. Seguridad, lint, pruebas, build e imagen sí corren en PR. Variables y secreto son por repositorio: no se depende de secretos de organización en un plan gratuito.

Fuentes: https://docs.sonarsource.com/sonarqube-cloud/administering-sonarcloud/managing-subscription/subscription-plans y https://github.com/SonarSource/sonarqube-scan-action
