---
description: Prepara el relevo (handoff) limpio para la ronda de auditoría de Antigravity
---
Prepara el cierre del bloque de trabajo para que **Antigravity** audite e integre tus cambios según `COLLABORATION.md`:

1. Revisa `git status`, `git diff --stat` y `git log -n 5 --oneline`.
2. Comprueba que ningún archivo en `src/` supera 300 líneas (`wc -l $(find src -name '*.ts' | sort)`).
3. Confirma que `npm run verify` (`test:changed`, solo tests de los últimos cambios) termina en verde.
4. Verifica que `TASKS.md` y `PROGRESS.md` reflejen con precisión los commits recientes, archivos modificados y cualquier nota o riesgo para la auditoría.
5. Devuelve un resumen breve del relevo listo para compartir con Antigravity.
