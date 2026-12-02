import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, ExternalLink, Smartphone, Wifi } from 'lucide-react';
import type { RoomView } from '../../shared/protocol';
import { Dialog } from '../ui/Primitives';

export function Pairing({ view, close }: { view: RoomView; close: () => void }) {
  const link = `${view.origin}/teacher?code=${view.code}`;
  const [qr, setQr] = useState('');
  const [copy, setCopy] = useState('');
  useEffect(() => {
    let live = true;
    QRCode.toDataURL(link, {
      width: 300,
      margin: 4,
      errorCorrectionLevel: 'M',
      color: { dark: '#282338', light: '#ffffff' },
    })
      .then((src) => {
        if (live) setQr(src);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [link]);
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopy('Lien copié');
    } catch {
      setCopy('Sélectionnez le lien ci-dessous pour le copier.');
    }
  };
  return (
    <Dialog
      title={view.teacherOnline ? 'Téléphone connecté' : 'Connecter le téléphone'}
      onClose={close}
      className="pair-dialog"
    >
      <p>
        {view.teacherOnline
          ? 'Votre télécommande est prête. Le téléphone pilote maintenant cet atelier.'
          : 'Scannez le QR code avec l’appareil photo de votre téléphone.'}
      </p>
      <div className="qr-frame">
        {qr ? (
          <img alt="QR code pour connecter la télécommande" src={qr} width="192" height="192" />
        ) : (
          <Smartphone size={48} />
        )}
      </div>
      <span className="wifi-note">
        <Wifi size={16} /> Sur le même réseau Wi-Fi
      </span>
      <div className="or-line">
        <span>ou avec le code de classe</span>
      </div>
      <div className="pair-code" data-testid="session-code">
        {view.code.slice(0, 3)} {view.code.slice(3)}
      </div>
      <a
        className="manual-address"
        href={`${view.origin}/teacher`}
        target="_blank"
        rel="noreferrer"
      >
        {view.origin.replace(/^https?:\/\//, '')}/teacher <ExternalLink size={13} />
      </a>
      <div className="pair-actions">
        <button className="btn quiet" onClick={copyLink}>
          {copy === 'Lien copié' ? <Check /> : <Copy />}{' '}
          {copy === 'Lien copié' ? copy : 'Copier le lien'}
        </button>
        <a className="btn primary" href={link} target="_blank" rel="noreferrer">
          Ouvrir <ExternalLink size={16} />
        </a>
      </div>
      {copy && copy !== 'Lien copié' && (
        <p className="copy-fallback" role="status">
          {copy}
          <input
            readOnly
            value={link}
            aria-label="Lien à copier"
            onFocus={(e) => e.target.select()}
          />
        </p>
      )}
    </Dialog>
  );
}
