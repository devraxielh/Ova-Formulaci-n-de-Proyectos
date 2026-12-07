import React, { useEffect, useState } from 'react';
import { Focus, Minimize } from 'lucide-react';
import { enfoqueActivo, oirEnfoque, ponerEnfoque } from '../../services/enfoque';

// Botón «Enfoque»: esconde el menú y lo demás para escribir sin distracciones. Se sale con el mismo botón o con Esc.
const Enfoque = () => {
    const [activo, setActivo] = useState(enfoqueActivo());
    useEffect(() => oirEnfoque(setActivo), []);
    return (
        <button type="button" className="ria-btn enf-btn" aria-pressed={activo} onClick={() => ponerEnfoque(!activo)} title={activo ? 'Salir del modo enfoque (Esc)' : 'Modo enfoque: solo la hoja para escribir'}>
            {activo ? <Minimize size={16} aria-hidden="true" /> : <Focus size={16} aria-hidden="true" />} <span>{activo ? 'Salir del enfoque' : 'Enfoque'}</span>
        </button>
    );
};

export default Enfoque;
