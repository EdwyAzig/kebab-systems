import { Construction } from 'lucide-react';
import { Section } from './business-ui';
export default function DeferredWork({ area }: { area: 'operations' | 'counter' }) {
  const operations = area === 'operations';
  const tasks = operations ? ['Disponibilità centralizzata di carne, pane, verdure e ingredienti.', 'Aggiornamento delle ricette collegate quando un ingrediente è esaurito.', 'Modalità pienone con tempi e capacità temporanei.', 'Riordino libero di categorie e prodotti.', 'Controllo dei carrelli precedenti dopo una variazione.'] : ['Griglia prodotti rapida per il personale al banco.', 'Configurazione compatta e inserimento di ordini telefonici.', 'Scelta contanti o carta al POS del locale.', 'Calcolo del resto e registrazione del pagamento.', 'Invio della comanda alla cucina con numero di ritiro.', 'Permessi del personale e collaudo con il dispositivo del banco.'];
  return <div className="business-page"><section className="business-deferred"><Construction size={40} /><strong>DA FARE</strong><h2>{operations ? 'Controlli operativi' : 'Banco rapido'}</h2><p>Pagina predisposta. Lo sviluppo di questa parte è previsto per una fase successiva.</p></section><Section title="Cosa c’è da realizzare"><ol className="business-task-list">{tasks.map(task => <li key={task}>{task}</li>)}</ol></Section></div>;
}
