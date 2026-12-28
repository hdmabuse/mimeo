import { describe, expect, it } from 'vitest'
import { resolve } from 'node:path'
import { createPathGrants } from '../src/main/pathGrants'

const absoluto = (nome: string): string => resolve(process.cwd(), nome)

describe('createPathGrants', () => {
  it('nega caminhos que nunca foram escolhidos pelo usuário', () => {
    const grants = createPathGrants()
    expect(grants.isGranted(absoluto('segredo.txt'))).toBe(false)
  })

  it('autoriza o caminho depois de concedido', () => {
    const grants = createPathGrants()
    grants.grant(absoluto('pagina.html'))
    expect(grants.isGranted(absoluto('pagina.html'))).toBe(true)
    expect(grants.isGranted(absoluto('outra.html'))).toBe(false)
  })

  it('não aceita caminhos relativos, vazios ou com byte nulo', () => {
    const grants = createPathGrants()
    grants.grant('relativo.html')
    grants.grant('')
    grants.grant('   ')
    grants.grant(`${absoluto('a.html')}\0`)
    expect(grants.isGranted('relativo.html')).toBe(false)
    expect(grants.isGranted('')).toBe(false)
    expect(grants.isGranted(`${absoluto('a.html')}\0`)).toBe(false)
  })

  it('ignora valores que não são texto', () => {
    const grants = createPathGrants()
    grants.grant(42)
    grants.grant(null)
    grants.grant({ caminho: absoluto('x.html') })
    expect(grants.isGranted(absoluto('x.html'))).toBe(false)
    expect(grants.isGranted(42)).toBe(false)
  })

  it('restaura abas e arquivos recentes de um estado de sessão', () => {
    const grants = createPathGrants()
    grants.grantFromState({
      recentFiles: [absoluto('recente.md')],
      tabs: [{ filePath: absoluto('aba.html') }, { filePath: null }, null, 'lixo']
    })
    expect(grants.isGranted(absoluto('recente.md'))).toBe(true)
    expect(grants.isGranted(absoluto('aba.html'))).toBe(true)
    expect(grants.isGranted(absoluto('fora.html'))).toBe(false)
  })

  it('aceita estados inválidos sem lançar erro', () => {
    const grants = createPathGrants()
    expect(() => grants.grantFromState(null)).not.toThrow()
    expect(() => grants.grantFromState('texto')).not.toThrow()
    expect(() => grants.grantFromState({ tabs: 'não é lista' })).not.toThrow()
  })
})
