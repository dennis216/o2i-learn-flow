// Entry of the view lab page (tools/island-viewlab/index.html). Not part of
// the site: the production build only bundles index.html.
import { createRoot } from 'react-dom/client';
import ViewLab from './ViewLab';

createRoot(document.getElementById('root')!).render(<ViewLab />);
