import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

const HYBRID_GROUP = 'X25519MLKEM768'
const CLASSICAL_FALLBACK = ['X25519', 'CurveP256', 'CurveP384', 'CurveP521']
const PQ_GROUPS = [HYBRID_GROUP, 'SecP256r1MLKEM768', 'SecP384r1MLKEM1024']

function read(relPath) {
  return fs.readFileSync(path.resolve(ROOT, relPath), 'utf8')
}

function curvePreferences(content, relPath) {
  const block = content.match(/curvePreferences:\n((?:[ \t]+- .+\n)+)/)
  assert.ok(block, `${relPath} must declare curvePreferences`)
  return [...block[1].matchAll(/- (\S+)/g)].map((match) => match[1])
}

test('bundled Traefik overlay pins a release that accepts post-quantum curve names', () => {
  const compose = read('docker-compose.fullapp.traefik.yml')
  assert.match(compose, /image:\s*traefik:v3\.8\.3/)
  assert.match(compose, /tls-options\.yml:\/etc\/traefik\/tls-options\.yml:ro/)
})

test('Traefik static config loads the hybrid TLS options file beside the Docker provider', () => {
  const staticConfig = read('docker/traefik/traefik.yml')
  assert.match(staticConfig, /filename:\s*\/etc\/traefik\/tls-options\.yml/)
  assert.match(staticConfig, /docker:/)
})

for (const relPath of ['docker/traefik/tls-options.yml', 'docker/traefik/dynamic.example.yml']) {
  test(`${relPath} offers ${HYBRID_GROUP} and keeps classical fallback`, () => {
    const content = read(relPath)
    const curves = curvePreferences(content, relPath)

    for (const group of PQ_GROUPS) {
      assert.ok(curves.includes(group), `${relPath} must offer ${group}`)
    }
    for (const group of CLASSICAL_FALLBACK) {
      assert.ok(curves.includes(group), `${relPath} must keep classical fallback ${group}`)
    }
    assert.match(content, /minVersion:\s*VersionTLS12/)
    assert.equal(curves.includes('MLKEM1024'), false, `${relPath} must not require pure ML-KEM`)
  })
}

test('production Dockerfile does not terminate TLS', () => {
  const dockerfile = read('Dockerfile')
  const runner = dockerfile.slice(dockerfile.lastIndexOf('FROM node:24-alpine AS runner'))
  assert.match(runner, /EXPOSE \$\{CONTAINER_PORT\}/)
  assert.match(runner, /CMD \["yarn", "start"\]/)
  assert.doesNotMatch(runner, /EXPOSE 443/)
  assert.doesNotMatch(runner, /X25519MLKEM768/)
})
