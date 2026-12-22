import React, { useRef, useState } from 'react';
import { Bot, Check, Copy, Download, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useProject } from '../../context/ProjectContext';
import './PromptIA.css';

/*
 * «Prompt para otra IA»: descarga un .md con el prompt de la sección abierta y el contexto completo del proyecto,
 * y muestra el prompt para copiarlo. Todo sale de lo guardado en el proyecto: no llama a Groq ni a ninguna IA.
 */
const slug = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

const descargar = (nombre, texto) => {
    const url = URL.createObjectURL(new Blob([texto], { type: 'text/markdown;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const PromptIA = () => {
    const { data, section, project } = useProject();
    const [abierto, setAbierto] = useState(null); // { prompt, archivo, nombre, etiqueta }
    const [copiado, setCopiado] = useState(false);
    const [error, setError] = useState('');
    const texto = useRef(null);

    const armar = async () => {
        setError('');
        setCopiado(false);
        try {
            const m = await import('../../services/promptIA');
            const etiqueta = m.etiquetaDe(section);
            const nombre = `prompt-${slug(etiqueta)}-${slug(data?.titulo || project?.name) || 'proyecto'}.md`;
            const armado = { prompt: m.promptSeccion(data, section), archivo: m.archivoParaIA(data, section, project?.name), nombre, etiqueta };
            descargar(armado.nombre, armado.archivo);
            setAbierto(armado);
        } catch (err) {
            setError('No se pudo armar el prompt. Recarga la página e intenta de nuevo.');
            setAbierto({ prompt: '', archivo: '', nombre: '', etiqueta: '' });
            console.error(err);
        }
    };
    const copiar = async () => {
        setError('');
        try {
            await navigator.clipboard.writeText(abierto.prompt);
            setCopiado(true);
            return;
        } catch { /* sin permiso para el portapapeles: se intenta la copia clásica */ }
        const area = texto.current;
        area?.focus();
        area?.select();
        if (area && document.execCommand('copy')) setCopiado(true);
        else setError('El navegador no dejó copiar: el texto quedó seleccionado, cópialo con Ctrl+C (Cmd+C en Mac).');
    };

    return (
        <>
            <button type="button" className="ria-btn pia-btn" onClick={() => (abierto ? setAbierto(null) : armar())} aria-expanded={Boolean(abierto)} title="Descarga el prompt de esta sección y el contexto del proyecto para usarlos en ChatGPT, Gemini, Claude u otra IA">
                <Bot size={16} aria-hidden="true" /> <span>Prompt para otra IA</span>
            </button>
            {abierto && createPortal(
                <div className="pia-panel" role="region" aria-label="Prompt para otra IA">
                    <header>
                        <b><Bot size={16} aria-hidden="true" /> Prompt para otra IA{abierto.etiqueta ? `: ${abierto.etiqueta}` : ''}</b>
                        <button type="button" className="pia-cerrar" onClick={() => setAbierto(null)} aria-label="Cerrar"><X size={16} /></button>
                    </header>
                    {error && <p className="pia-error" role="alert">{error}</p>}
                    {abierto.prompt && (
                        <>
                            <p className="pia-nota">Se descargó <b>{abierto.nombre}</b> con las dos cosas: el prompt de esta sección y el contexto completo del proyecto. Pega el prompt en ChatGPT, Gemini o Claude y adjunta el archivo.</p>
                            <textarea ref={texto} className="pia-texto" readOnly value={abierto.prompt} aria-label="Prompt de la sección" onFocus={(e) => e.target.select()} />
                            <div className="pia-acciones">
                                <button type="button" className="pro-btn pro-btn--primary" onClick={copiar}>{copiado ? <><Check size={16} /> Copiado</> : <><Copy size={16} /> Copiar prompt</>}</button>
                                <button type="button" className="pro-btn pro-btn--ghost" onClick={() => descargar(abierto.nombre, abierto.archivo)}><Download size={16} /> Descargar otra vez</button>
                            </div>
                            <p className="pia-nota">Se arma solo con lo guardado en tu proyecto: no usa la IA de la plataforma ni gasta tus solicitudes. No incluye tu nombre ni tu correo. Revisa lo que te responda la otra IA: tú respondes por el texto que entregas.</p>
                        </>
                    )}
                </div>,
                document.body,
            )}
        </>
    );
};

export default PromptIA;
