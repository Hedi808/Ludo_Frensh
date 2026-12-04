import { createRoot } from 'react-dom/client';
import './ui/base.css';

// The projector never downloads the remote UI; the phone never loads the mixer.
const route = /^\/teacher\/?$/.test(location.pathname)
  ? import('./teacher/Teacher')
  : import('./classroom/ClassroomShell');
void route.then(({ default: Page }) =>
  createRoot(document.getElementById('root')!).render(<Page />),
);
