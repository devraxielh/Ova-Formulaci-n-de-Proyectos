// Modo enfoque: oculta el menú y lo que rodea al constructor para escribir sin distracciones.
// Estado compartido (lo cambian los botones de la clase y lo lee la aplicación para mostrar «Salir»).
let activo = false;
const oyentes = new Set();
export const enfoqueActivo = () => activo;
export const ponerEnfoque = (valor) => {
    activo = Boolean(valor);
    if (typeof document !== 'undefined') document.documentElement.classList.toggle('modo-enfoque', activo);
    oyentes.forEach((fn) => fn(activo));
};
export const oirEnfoque = (fn) => { oyentes.add(fn); return () => oyentes.delete(fn); };
