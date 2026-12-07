// Lectura en voz alta: el texto de una sección se parte en oraciones para leerlas una por una
// (así se puede pausar, saltar y ver cuál suena torpe).

const ABREVIATURAS = ['et al', 'p. ej', 'etc', 'aprox', 'Dr', 'Dra', 'Sr', 'Sra', 'núm', 'vol', 'pp', 'ed', 'cap', 'fig', 'art', 'No', 'n.º', 'Ud', 'Uds', 'S.A', 'Ltda'];
const marca = '\u0001';

const limpiar = (texto) => String(texto || '')
    .replace(/\[\[[a-z0-9:]{3,}\]\]/gi, '') // marcas internas de tablas y figuras
    .replace(/\*\*?([^*]+)\*\*?/g, '$1') // negritas y cursivas
    .replace(/^#{1,6}\s*/gm, '') // títulos
    .replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, '') // viñetas y numeración
    .replace(/[ \t]+/g, ' ')
    // Títulos en MAYÚSCULAS: algunas voces los deletrean; se leen en minúscula.
    .replace(/^[^\p{Ll}\n]*\p{Lu}{4,}[^\p{Ll}\n]*$/gmu, (t) => t.charAt(0) + t.slice(1).toLowerCase());

export const oracionesDe = (texto) => {
    let s = limpiar(texto);
    ABREVIATURAS.forEach((a) => { s = s.replace(new RegExp(`\\b${a.replace(/\./g, '\\.')}\\.`, 'g'), `${a}${marca}`); });
    // Números decimales (3.5, 0,81) no cortan la oración; solo un punto seguido de espacio y mayúscula, ¿ o ¡.
    return s.split(/\n+/)
        .flatMap((linea) => linea.split(/(?<=[.!?…])\s+(?=[¿¡«"(]?[\p{Lu}\d])/u))
        .map((o) => o.replaceAll(marca, '.').trim())
        .filter((o) => /[\p{L}\d]/u.test(o));
};

// La voz en español más cercana: Colombia, luego Latinoamérica, luego España, luego cualquiera en español.
export const vozEspanol = (voces) => {
    const es = (voces || []).filter((v) => /^es([-_]|$)/i.test(v.lang));
    const pref = ['es-CO', 'es-MX', 'es-US', 'es-419', 'es-AR', 'es-ES'];
    for (const p of pref) { const v = es.find((x) => x.lang.replace('_', '-').toLowerCase() === p.toLowerCase()); if (v) return v; }
    return es[0] || null;
};
