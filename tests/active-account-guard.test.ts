import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// Un account sospeso con una sessione aperta non deve poter usare alcuna funzione riservata.
const files = ['src/lib', 'src/utils'].flatMap((dir) =>
  readdirSync(dir).filter((name) => name.endsWith('.functions.ts')).map((name) => `${dir}/${name}`))

describe('Funzioni riservate e account sospesi', () => {
  it.each(files)('%s non accetta la sola sessione valida', (file) => {
    expect(readFileSync(file, 'utf8')).not.toMatch(/middleware\(\[\s*(requireMfaSession|requireSupabaseAuth)\s*\]\)/)
  })
})
