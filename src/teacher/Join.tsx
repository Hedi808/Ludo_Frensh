import { useState, type FormEvent } from 'react';
import { ArrowRight, Smartphone, Wifi } from 'lucide-react';
import type { Connection } from '../lib/room';

export function JoinClass({ room }: { room: Connection }) {
  const [code, setCode] = useState(
    (new URLSearchParams(location.search).get('code') || '').replace(/\D/g, '').slice(0, 6),
  );
  const [invalid, setInvalid] = useState(false);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (code.length !== 6) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    room.join(code);
  };
  return (
    <main className="join-main">
      <div className="join-avatar" aria-hidden="true">
        <img src="/art/studio.webp" alt="" />
      </div>
      <div className="remote-kicker">
        <Smartphone size={17} /> Télécommande
      </div>
      <h1>Rejoindre la classe</h1>
      <p>
        Saisissez le code affiché sur l’écran de classe pour guider la leçon avec votre téléphone.
      </p>
      <form onSubmit={submit} noValidate>
        <label htmlFor="class-code">Code de classe</label>
        <input
          id="class-code"
          className="code-input"
          inputMode="numeric"
          pattern="[0-9]{6}"
          autoComplete="off"
          placeholder="000 000"
          value={code}
          maxLength={7}
          aria-invalid={invalid || !!room.error}
          aria-describedby="join-message"
          onChange={(e) => {
            setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
            setInvalid(false);
          }}
        />
        <div id="join-message" aria-live="polite">
          {(invalid || room.error || room.status === 'offline') && (
            <p className="form-error">
              {invalid
                ? 'Entrez les 6 chiffres du code de classe.'
                : room.error || 'Serveur indisponible. Vérifiez le Wi-Fi de la classe.'}
            </p>
          )}
        </div>
        <button className="btn primary wide" disabled={room.status === 'connecting'}>
          {room.status === 'connecting' ? 'Connexion…' : 'Rejoindre la classe'} <ArrowRight />
        </button>
      </form>
      <span className="wifi-note">
        <Wifi size={16} /> Utilisez le même Wi-Fi que l’écran de classe.
      </span>
    </main>
  );
}
