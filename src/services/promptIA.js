// «Prompt para otra IA»: arma, para la sección abierta, un prompt con el contexto del proyecto y, aparte,
// el contexto completo del proyecto en Markdown, para usarlos en ChatGPT, Gemini, Claude u otra IA.
// No incluye nombres de los integrantes ni datos de la cuenta: solo el contenido del proyecto.
import { buildDocument } from './projectDoc.js';
import { CRITERIOS } from './evaluacionDoc.js';
import { SECCIONES_MENU } from '../data/secciones.js';

const t = (v) => String(v ?? '').trim();
const limpio = (v) => t(v).replace(/\[\[[a-z0-9:]{3,}\]\]/gi, '').replace(/[ \t]+\n/g, '\n');

// Lo que debe tener cada sección. Las de la evaluación de proyectos, y aquí las que esa evaluación no cubre.
const CRITERIOS_EXTRA = {
    ideacion: [['tema', 'Define un tema concreto y viable de investigar'], ['problema', 'Identifica una situación problemática real'], ['poblacion', 'Dice a quién afecta y dónde']],
    titulo: [['variables', 'Nombra las variables o el fenómeno de estudio'], ['poblacion', 'Indica la población y el lugar'], ['extension', 'Es claro y breve (unas 15 a 20 palabras), sin siglas ni signos de pregunta'], ['coherencia', 'Coincide con la pregunta y el objetivo general']],
    pregunta: [['clara', 'Es una sola pregunta, clara y que se puede responder con datos'], ['variables', 'Incluye las variables, la población, el lugar y el tiempo'], ['enfoque', 'Corresponde al alcance del estudio (describir, relacionar, comparar o explicar)'], ['etica', 'No es de sí o no ni presupone la respuesta']],
    arbol: [['central', 'El problema central está en una sola frase, en negativo y sin soluciones'], ['causas', 'Las causas explican por qué ocurre el problema'], ['efectos', 'Los efectos muestran qué pasa si no se atiende']],
    arbolobjetivos: [['objetivo', 'El problema central se convierte en una situación deseada'], ['medios', 'Cada causa se convierte en un medio'], ['fines', 'Cada efecto se convierte en un fin']],
    referencias: [['apa', 'Cada referencia sigue APA 7 (autor, año, título, fuente, DOI o URL)'], ['citadas', 'Todas las referencias están citadas en el texto y todas las citas tienen referencia'], ['recientes', 'La mayoría son de los últimos cinco a diez años y de fuentes académicas']],
};
export const criteriosDe = (tab) => (CRITERIOS[tab] || CRITERIOS_EXTRA[tab] || []).map(([, texto]) => texto);
export const etiquetaDe = (tab) => SECCIONES_MENU.find((s) => s.id === tab)?.label || tab;

// Un bloque del documento en Markdown.
const bloqueMd = (b) => {
    if (b.type === 'heading') return `\n#### ${limpio(b.titulo || b.text)}`;
    if (b.type === 'sub') return `\n**${limpio(b.text)}**`;
    if (b.type === 'list') return b.items.map((it, i) => `${b.nums ? `${b.nums[i]}.` : '-'} ${limpio(it)}`).join('\n');
    if (b.type === 'table') {
        const cab = b.head || b.rows[0] || [];
        const filas = b.head ? b.rows : b.rows.slice(1);
        const fila = (celdas) => `| ${celdas.map((c) => limpio(c).replace(/\|/g, '/').replace(/\n/g, ' ')).join(' | ')} |`;
        return [b.caption ? `*Tabla: ${limpio(b.caption)}*` : '', fila(cab), `|${cab.map(() => ' --- ').join('|')}|`, ...filas.map(fila), b.foot ? b.foot.filter(Boolean).join(': ') : ''].filter(Boolean).join('\n');
    }
    if (b.type === 'gantt') return [`*${limpio(b.caption || 'Cronograma')}*`, ...b.rows.map((r) => `- ${limpio(r.actividad || r.fase)}: ${String(b.unidad || '').toLowerCase()} ${r.inicio} a ${r.fin}`)].join('\n');
    if (b.type === 'figure') {
        const partes = [`*Figura: ${limpio(b.caption || 'sin título')}*`];
        // Árboles: su contenido en texto, para que la IA lo pueda leer.
        Object.entries(b.arbol || {}).forEach(([k, v]) => {
            if (Array.isArray(v) && v.length) partes.push(`- ${k[0].toUpperCase()}${k.slice(1)}: ${v.map(limpio).filter(Boolean).join('; ')}`);
            else if (typeof v === 'string' && t(v)) partes.push(`- ${k[0].toUpperCase()}${k.slice(1)}: ${limpio(v)}`);
        });
        return partes.join('\n');
    }
    return limpio(b.text);
};
const contenidoMd = (secciones) => secciones.map((s) => s.content.map(bloqueMd).join('\n\n')).join('\n\n').replace(/\n{3,}/g, '\n\n').trim();

// Secciones del documento que corresponden a una herramienta del menú (sin portada ni anexos).
const seccionesDe = (doc, tab) => doc.filter((s) => s.tab === tab && s.content.length > 0 && s.id !== 'preliminares' && s.id !== 'anexos');
export const textoSeccion = (data, tab) => contenidoMd(seccionesDe(buildDocument(data), tab));

// Datos clave para ubicar a la IA en el proyecto.
export const datosClave = (data = {}) => {
    const o = data.objetivosForm || {};
    const especificos = (o.especificos || []).map(t).filter(Boolean);
    const filas = [
        ['Título', t(data.titulo)],
        ['Pregunta de investigación', t(data.pregunta)],
        ['Objetivo general', t(o.general) || t(data.objetivoGeneral)],
        ['Objetivos específicos', especificos.length ? `\n${especificos.map((e, i) => `  ${i + 1}. ${e}`).join('\n')}` : ''],
        ['Enfoque', t(data.enfoque)],
        ['Tipo de investigación', t(data.tipoInvestigacion)],
        ['Diseño', t(data.diseno)],
        ['Población', t(data.poblacionSugerida).split(/(?<=\.)\s/)[0]],
        ['Lugar', t(data.ciudad)],
    ].filter(([, v]) => v);
    return filas.length ? filas.map(([k, v]) => `- **${k}:** ${v}`).join('\n') : '- Todavía no hay título, pregunta ni objetivos guardados.';
};

// Qué secciones tienen texto y cuáles faltan, en el orden del menú.
export const estadoSecciones = (data) => {
    const doc = buildDocument(data);
    return SECCIONES_MENU.map(({ id, label }) => {
        const texto = contenidoMd(seccionesDe(doc, id));
        const palabras = texto ? texto.split(/\s+/).length : 0;
        return { id, label, palabras };
    });
};

const PIE_REGLAS = [
    'Escribe en español, con lenguaje académico claro y en tercera persona.',
    'No inventes datos, cifras, autores, normas ni citas. Si hace falta una fuente, escribe [FUENTE: qué dato hace falta] para que yo la busque.',
    'Usa citas y referencias en APA 7 solo con las fuentes que ya aparecen en mi proyecto o las que te pida verificar.',
    'Mantén mi pregunta y mis objetivos; si ves una incoherencia con ellos, dímelo en vez de cambiarlos.',
];

// Prompt para trabajar una sección con otra IA.
export const promptSeccion = (data, tab) => {
    const etiqueta = etiquetaDe(tab);
    const texto = textoSeccion(data, tab);
    const criterios = criteriosDe(tab);
    const tarea = texto
        ? [
            `Revisa mi sección «${etiqueta}» con los criterios de arriba: para cada uno di si se cumple, se cumple en parte o no se cumple, y cita la frase de mi texto que lo muestra.`,
            'Señala las frases confusas, repetidas o que no concuerdan con mi pregunta y mis objetivos.',
            `Propón una versión mejorada de la sección «${etiqueta}» que conserve mis ideas y mis fuentes, y al final explica en una lista qué cambiaste y por qué.`,
        ]
        : [
            `Todavía no he escrito la sección «${etiqueta}». Antes de redactar, hazme las preguntas que necesites sobre mi proyecto (máximo cinco).`,
            `Con mis respuestas, redacta un borrador de la sección «${etiqueta}» que cumpla los criterios de arriba y concuerde con mi pregunta y mis objetivos.`,
            'Marca con [COMPLETAR: …] lo que yo deba confirmar o investigar.',
        ];
    return [
        'Actúa como asesor de proyectos de investigación universitarios. Estoy formulando un proyecto de investigación y necesito ayuda con una sección.',
        '',
        '## Mi proyecto',
        datosClave(data),
        '',
        `## Sección: ${etiqueta}`,
        texto ? `Esto es lo que llevo escrito:\n\n"""\n${texto}\n"""` : 'Todavía no he escrito nada en esta sección.',
        '',
        ...(criterios.length ? [`## Qué debe tener la sección «${etiqueta}»`, ...criterios.map((c) => `- ${c}`), ''] : []),
        '## Tu tarea',
        ...tarea.map((x, i) => `${i + 1}. ${x}`),
        '',
        '## Reglas',
        ...PIE_REGLAS.map((r) => `- ${r}`),
    ].join('\n');
};

// Contexto completo del proyecto, para adjuntarlo a la otra IA.
export const contextoProyecto = (data, nombre = '') => {
    const doc = buildDocument(data);
    const estado = estadoSecciones(data);
    const faltan = estado.filter((s) => !s.palabras);
    const cuerpo = SECCIONES_MENU.map(({ id, label }) => {
        const texto = contenidoMd(seccionesDe(doc, id));
        return texto ? `### ${label}\n\n${texto}` : '';
    }).filter(Boolean);
    const anexos = doc.find((s) => s.id === 'anexos');
    return [
        `# Contexto del proyecto${t(data?.titulo) ? `: ${t(data.titulo)}` : nombre ? `: ${nombre}` : ''}`,
        '',
        '> Exportado desde PROJECTSIA para trabajar con otra IA. Contiene el contenido guardado del proyecto, sin datos de las cuentas.',
        '',
        '## Datos clave',
        datosClave(data),
        '',
        '## Estado de las secciones',
        ...estado.map((s) => `- [${s.palabras ? 'x' : ' '}] ${s.label}${s.palabras ? ` (${s.palabras} palabras)` : ': sin escribir'}`),
        '',
        ...(faltan.length ? ['## Qué falta', ...faltan.map((s) => `- ${s.label}: ${criteriosDe(s.id).slice(0, 3).join('; ') || 'por escribir'}.`), ''] : []),
        '## Contenido del proyecto',
        '',
        cuerpo.length ? cuerpo.join('\n\n') : '_Todavía no hay secciones con texto._',
        ...(anexos?.content.length ? ['', '## Anexos', '', contenidoMd([anexos])] : []),
        '',
    ].join('\n');
};

// Un solo archivo con las dos cosas: el prompt de la sección y, debajo, el contexto completo del proyecto.
export const archivoParaIA = (data, tab, nombre = '') => [
    `# Prompt para otra IA: ${etiquetaDe(tab)}`,
    '',
    'Copia el prompt de abajo en ChatGPT, Gemini, Claude u otra IA y adjunta este mismo archivo para que conozca todo el proyecto.',
    '',
    '```text',
    promptSeccion(data, tab),
    '```',
    '',
    '---',
    '',
    contextoProyecto(data, nombre),
].join('\n');
