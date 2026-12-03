#!/usr/bin/env bash
# ignoreCommand da Vercel: exit 0 = NÃO gerar deploy; exit 1 = gerar. Na dúvida, gera (nunca bloqueia código).
# Poupa o Function Storage do plano grátis (issue #221).
# Só .md (em qualquer pasta, incl. docs/) conta como "sem código"; .github/, .claude/ e scripts/ci/ nunca são pulados
# (mesma regra do caminho rápido do gate). Migrations não entram: o gate espera prévia para elas.
set -u
so_md() { # stdin: lista de arquivos; sucesso se não vazia e só com .md fora de pastas protegidas
  local n=0 f
  while IFS= read -r f; do
    [ -n "$f" ] || continue
    case "$f" in
      .github/*|.claude/*|scripts/ci/*|supabase/*) return 1 ;;
      *.md) n=$((n + 1)) ;;
      *) return 1 ;;
    esac
  done
  [ "$n" -gt 0 ]
}

if [ "${VERCEL_ENV:-}" = production ]; then
  git diff --name-only HEAD^ HEAD 2>/dev/null | so_md && exit 0
  exit 1
fi

# Prévias desativadas (issue #276): o gate roda o E2E no app compilado no runner; a Vercel não gasta CPU com PRs.
exit 0
