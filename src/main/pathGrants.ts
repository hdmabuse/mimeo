/**
 * Caminhos que o processo principal aceita ler ou gravar a pedido do renderer.
 *
 * Um caminho só é autorizado quando o usuário o escolheu num diálogo do sistema
 * (abrir ou salvar) ou quando ele consta do estado de sessão salvo pelo próprio app
 * (abas e arquivos recentes). Assim, código injetado no renderer não consegue ler
 * nem sobrescrever arquivos arbitrários do disco pelo IPC.
 */
import { isAbsolute, resolve } from 'node:path'

export interface PathGrants {
  /** Autoriza um caminho absoluto. Valores inválidos são ignorados. */
  grant(path: unknown): void
  /** Diz se o caminho foi autorizado antes. */
  isGranted(path: unknown): boolean
  /** Autoriza os caminhos de abas e arquivos recentes de um estado de sessão. */
  grantFromState(state: unknown): void
}

function normalize(path: unknown): string | null {
  if (typeof path !== 'string') return null
  if (path.trim() === '' || path.includes('\0') || !isAbsolute(path)) return null
  return resolve(path)
}

export function createPathGrants(): PathGrants {
  const granted = new Set<string>()

  const grant = (path: unknown): void => {
    const normalized = normalize(path)
    if (normalized) granted.add(normalized)
  }

  return {
    grant,
    isGranted(path) {
      const normalized = normalize(path)
      return normalized !== null && granted.has(normalized)
    },
    grantFromState(state) {
      if (!state || typeof state !== 'object') return
      const { recentFiles, tabs } = state as { recentFiles?: unknown; tabs?: unknown }
      if (Array.isArray(recentFiles)) recentFiles.forEach(grant)
      if (Array.isArray(tabs)) {
        for (const tab of tabs) {
          if (tab && typeof tab === 'object') grant((tab as { filePath?: unknown }).filePath)
        }
      }
    }
  }
}
