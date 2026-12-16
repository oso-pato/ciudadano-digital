---
description: Verifica límite de 300 líneas en src/ y ejecuta npm run verify completo
---
1. Verifica el conteo de líneas de todos los archivos en `src/` ejecutando:
   `wc -l $(find src -name '*.ts' | sort)`
   Si algún archivo supera las 300 líneas, repórtalo inmediatamente con una propuesta concreta de refactorización modular.
2. Ejecuta `npm run verify` (`typecheck`, `build` y `test:e2e`).
3. Resume el resultado en formato breve: estado de líneas, errores de TypeScript, build y resultados de Playwright.
