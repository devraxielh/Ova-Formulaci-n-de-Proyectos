import test from 'node:test';
import assert from 'node:assert/strict';

const { oracionesDe, vozEspanol } = await import('../src/services/lectura.js');

test('lectura en voz alta: oraciones sin cortar en abreviaturas, decimales ni marcas internas', () => {
    assert.deepEqual(
        oracionesDe('**Introducción.** En Colombia, el 3.5 % deserta (Pérez et al., 2020). ¿Por qué ocurre? Según el Dr. Gómez, etc. hay causas.\n- Viñeta sin punto\n[[tabla:abc123]]\n¡Es grave! 2024 fue peor.'),
        ['Introducción.', 'En Colombia, el 3.5 % deserta (Pérez et al., 2020).', '¿Por qué ocurre?', 'Según el Dr. Gómez, etc. hay causas.', 'Viñeta sin punto', '¡Es grave!', '2024 fue peor.'],
    );
    assert.deepEqual(oracionesDe(''), []);
    assert.deepEqual(oracionesDe('1 PLANTEAMIENTO DEL PROBLEMA\nTexto.'), ['1 planteamiento del problema', 'Texto.']);
    assert.equal(vozEspanol([{ lang: 'en-US' }, { lang: 'es-ES', name: 'España' }, { lang: 'es_MX', name: 'México' }]).name, 'México');
    assert.equal(vozEspanol([{ lang: 'en-US' }]), null);
});
