import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Headphones, Pause, Play, SkipBack, SkipForward, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useProject } from '../../context/ProjectContext';
import { buildDocument, documentText } from '../../services/projectDoc';
import { oracionesDe, vozEspanol } from '../../services/lectura';
import './Escuchar.css';

/*
 * Botón «Escuchar» de la barra de las clases: lee en voz alta lo que el estudiante guardó en la sección abierta,
 * oración por oración, para detectar frases torpes al oído. Usa la voz del navegador (no gasta IA ni datos).
 */
const VELOCIDADES = [0.8, 1, 1.2, 1.4];

const Escuchar = () => {
    const { data, section } = useProject();
    const [abierto, setAbierto] = useState(false);
    const [actual, setActual] = useState(-1);
    const [sonando, setSonando] = useState(false);
    const [velocidad, setVelocidad] = useState(1);
    const [voz, setVoz] = useState(null);
    const lista = useRef(null);
    const soportado = typeof window !== 'undefined' && 'speechSynthesis' in window;

    // El texto guardado de la sección abierta: lo mismo que va al documento.
    const oraciones = useMemo(() => {
        const partes = buildDocument(data).filter((s) => s.tab === section && s.content.length > 0 && s.id !== 'preliminares' && s.id !== 'anexos');
        const texto = partes.map((s) => documentText('', [{ ...s, inDocument: true }]).split('\n').slice(2).join('\n')).join('\n');
        return oracionesDe(texto);
    }, [data, section]);

    useEffect(() => {
        if (!soportado) return undefined;
        const cargar = () => setVoz(vozEspanol(window.speechSynthesis.getVoices()));
        cargar();
        window.speechSynthesis.addEventListener?.('voiceschanged', cargar);
        return () => window.speechSynthesis.removeEventListener?.('voiceschanged', cargar);
    }, [soportado]);
    // Al cambiar de sección o cerrar la página, se calla.
    useEffect(() => () => { if (soportado) window.speechSynthesis.cancel(); }, [section, soportado]);
    useEffect(() => { lista.current?.querySelector('[data-actual="true"]')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [actual]);

    // Lee desde la oración `i` y sigue con las demás; cada una es un enunciado aparte (así no se corta en Chrome).
    const leerDesde = (i, vel = velocidad) => {
        if (!soportado) return;
        window.speechSynthesis.cancel();
        if (i < 0 || i >= oraciones.length) { setSonando(false); setActual(-1); return; }
        const u = new SpeechSynthesisUtterance(oraciones[i]);
        u.lang = voz?.lang || 'es-CO';
        if (voz) u.voice = voz;
        u.rate = vel;
        u.onend = () => { if (u.cancelado) return; leerDesde(i + 1, vel); };
        u.onerror = () => { if (!u.cancelado) setSonando(false); };
        setActual(i);
        setSonando(true);
        window.speechSynthesis.speak(u);
        Escuchar.ultimo = u;
    };
    const detener = () => { if (Escuchar.ultimo) Escuchar.ultimo.cancelado = true; window.speechSynthesis?.cancel(); setSonando(false); };
    const pausar = () => { detener(); };
    const cerrar = () => { detener(); setActual(-1); setAbierto(false); };
    const cambiarVelocidad = (v) => { setVelocidad(v); if (sonando) { if (Escuchar.ultimo) Escuchar.ultimo.cancelado = true; leerDesde(actual, v); } };
    const saltar = (i) => { if (Escuchar.ultimo) Escuchar.ultimo.cancelado = true; leerDesde(Math.max(0, Math.min(oraciones.length - 1, i))); };

    return (
        <>
            <button type="button" className="ria-btn esc-btn" onClick={() => (abierto ? cerrar() : setAbierto(true))} aria-expanded={abierto} title="Escuchar esta sección en voz alta">
                <Headphones size={16} aria-hidden="true" /> <span>Escuchar</span>
            </button>
            {abierto && createPortal(
                <div className="esc-panel" role="region" aria-label="Lectura en voz alta">
                    <header>
                        <b><Headphones size={16} aria-hidden="true" /> Escuchar la sección</b>
                        <button type="button" className="esc-cerrar" onClick={cerrar} aria-label="Cerrar la lectura"><X size={16} /></button>
                    </header>
                    {!soportado && <p className="esc-nota">Este navegador no puede leer en voz alta. Prueba con Chrome, Edge o Safari.</p>}
                    {soportado && oraciones.length === 0 && <p className="esc-nota">Todavía no hay texto guardado en esta sección. Escribe en «Construcción» y vuelve a tocar «Escuchar».</p>}
                    {soportado && oraciones.length > 0 && (
                        <>
                            <p className="esc-actual" aria-live="polite">{actual >= 0 ? oraciones[actual] : 'Toca ▶ para oír tu texto. Si una oración suena enredada al oído, también se leerá así.'}</p>
                            <div className="esc-controles">
                                <button type="button" onClick={() => saltar(actual - 1)} disabled={actual <= 0} aria-label="Oración anterior"><SkipBack size={16} /></button>
                                {sonando
                                    ? <button type="button" className="esc-play" onClick={pausar} aria-label="Pausar"><Pause size={18} /></button>
                                    : <button type="button" className="esc-play" onClick={() => leerDesde(actual >= 0 ? actual : 0)} aria-label={actual >= 0 ? 'Seguir leyendo' : 'Leer'}><Play size={18} /></button>}
                                <button type="button" onClick={() => saltar(actual + 1)} disabled={actual < 0 || actual >= oraciones.length - 1} aria-label="Oración siguiente"><SkipForward size={16} /></button>
                                <span className="esc-cuenta">{actual >= 0 ? actual + 1 : 0} de {oraciones.length}</span>
                                <label className="esc-vel">
                                    <span>Velocidad</span>
                                    <select value={velocidad} onChange={(e) => cambiarVelocidad(Number(e.target.value))}>
                                        {VELOCIDADES.map((v) => <option key={v} value={v}>{String(v).replace('.', ',')}×</option>)}
                                    </select>
                                </label>
                            </div>
                            <ol className="esc-lista" ref={lista}>
                                {oraciones.map((o, i) => (
                                    // eslint-disable-next-line react/no-array-index-key
                                    <li key={i} data-actual={i === actual}><button type="button" onClick={() => saltar(i)}>{o}</button></li>
                                ))}
                            </ol>
                            <p className="esc-nota">Se lee lo guardado en la sección. Toca una oración para oírla desde ahí.{voz ? '' : ' No se encontró una voz en español en este equipo: se usa la voz por defecto.'}</p>
                        </>
                    )}
                </div>,
                document.body,
            )}
        </>
    );
};

export default Escuchar;
