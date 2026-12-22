import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const m = await import('../src/services/promptIA.js');
const ejemplo = JSON.parse(fs.readFileSync(new URL('../server/ejemplos/sistemas.json', import.meta.url), 'utf8'));

test('prompt para otra IA: contexto, texto de la sección, criterios y reglas', () => {
    const p = m.promptSeccion(ejemplo.data, 'justificacion');
    assert.match(p, /\*\*Pregunta de investigación:\*\* ¿Qué factores/);
    assert.match(p, /## Sección: Justificación\nEsto es lo que llevo escrito/);
    assert.match(p, /Explica para qué sirve el estudio/); // criterio de la evaluación
    assert.match(p, /No inventes datos/);
    // Sección vacía: pide preguntar y redactar un borrador.
    assert.match(m.promptSeccion({}, 'introduccion'), /Todavía no he escrito la sección «Introducción»/);
    // Secciones sin criterios de la evaluación también tienen los suyos.
    assert.ok(m.criteriosDe('titulo').length && m.criteriosDe('pregunta').length && m.criteriosDe('referencias').length);
});

test('archivo .md: trae el prompt y el contexto completo, sin marcas internas', () => {
    const f = m.archivoParaIA(ejemplo.data, 'planteamiento', ejemplo.nombre);
    assert.match(f, /^# Prompt para otra IA: Planteamiento del problema/);
    assert.match(f, /# Contexto del proyecto: Factores asociados/);
    assert.match(f, /- \[x\] Metodología \(\d+ palabras\)/);
    assert.match(f, /\| Fase \| Actividad \|/); // tablas en Markdown
    assert.ok(!f.includes('[['));
    const vacio = m.contextoProyecto({});
    assert.match(vacio, /- \[ \] Introducción: sin escribir/);
    assert.match(vacio, /## Qué falta/);
});
