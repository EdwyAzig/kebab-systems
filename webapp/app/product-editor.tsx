'use client';

import { useState } from 'react';
import { Check, CheckCircle2, ImageIcon, SlidersHorizontal, Wheat, FileText, Plus, Upload, ChevronDown, Camera } from 'lucide-react';
import { allergens, euro } from '../lib/catalog';
import type { AllergenId, ProductOverride } from '../lib/catalog';
import { photo, photoAssets, photoPosition } from '../lib/photos';
import FoodIcon from './ui/food-icon';
import Modal from './ui/modal';
import OptionSettings from './option-settings';
import { optionConfigurationIssue } from '../lib/option-config';

type Tab = 'product' | 'options' | 'allergens' | 'photos';
const tabs = [ ['product', 'Prodotto', FileText], ['options', 'Opzioni', SlidersHorizontal], ['allergens', 'Allergeni', Wheat], ['photos', 'Foto', ImageIcon] ] as const;

export default function ProductEditor({ value, onClose, onSave }: { id: string; value: ProductOverride; onClose: () => void; onSave: (value: ProductOverride) => void }) {
  const [draft, setDraft] = useState<ProductOverride>(structuredClone(value));
  const [price, setPrice] = useState((value.priceCents / 100).toFixed(2));
  const [tab, setTab] = useState<Tab>('product');
  const [allergenMode, setAllergenMode] = useState<'allergens' | 'mayContain'>('allergens');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const cents = Math.round(Number(price.replace(',', '.')) * 100);
  const validPrice = Number.isSafeInteger(cents) && cents >= 50 && cents <= 10000;
  const optionIssue = optionConfigurationIssue(draft.optionGroups, cents);
  function toggleAllergen(id: AllergenId) {
    setDraft({ ...draft, allergensConfirmed: false, [allergenMode]: draft[allergenMode].includes(id) ? draft[allergenMode].filter((item) => item !== id) : [...draft[allergenMode], id] });
  }
  async function upload(file?: File) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setUploadError('Scegli una foto fino a 5 MB.'); return; }
    setUploading(true); setUploadError('');
    try {
      const response = await fetch('/api/photos', { method: 'POST', headers: { 'Content-Type': file.type }, body: file });
      const result = await response.json() as { id: string; error?: string };
      if (!response.ok) throw new Error(result.error ?? 'Caricamento non riuscito.');
      setDraft((current) => ({ ...current, photoId: result.id }));
    } catch (error) { setUploadError(error instanceof Error ? error.message : 'Caricamento non riuscito.'); }
    finally { setUploading(false); }
  }
  const image = photo(draft.photoId);
  return <Modal title="La scheda prodotto" onClose={onClose} wide icon={SlidersHorizontal} className="editor-modal">
    <div className="editor-product-summary"><div className="editor-summary-image">{image ? <img src={image} alt={draft.name} /> : <Camera size={24} />}</div><div><strong>{draft.name}</strong><span>{validPrice ? euro(cents) : 'Controlla il prezzo'}</span></div><span className={`verification-badge ${draft.allergensConfirmed ? 'verified' : ''}`}><Wheat size={15} />{draft.allergensConfirmed ? 'Verificato' : 'Da verificare'}</span></div>
    <nav className="editor-tabs" aria-label="Sezioni scheda prodotto">{tabs.map(([id, name, Icon]) => <button key={id} className={id === tab ? 'active' : ''} aria-pressed={id === tab} onClick={() => setTab(id)}><Icon size={18} /><span>{name}</span></button>)}</nav>
    <div className="editor-tab-panel" key={tab}>
      {tab === 'product' && <div className="editor-fields"><label className="field">Nome del prodotto<input maxLength={80} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label><label className="field price-field">Prezzo<span className="currency-input"><span>€</span><input aria-label="Prezzo in euro" inputMode="decimal" value={price} onChange={(event) => setPrice(event.target.value)} /></span></label><label className="field full-field">Descrizione breve<textarea maxLength={350} value={draft.description} placeholder="Cosa rende speciale questo prodotto?" onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label><label className="field full-field">Ingredienti base<textarea maxLength={600} value={draft.ingredients} placeholder="Gli ingredienti della tua ricetta" onChange={(event) => setDraft({ ...draft, ingredients: event.target.value, allergensConfirmed: false })} /></label></div>}
      {tab === 'options' && <OptionSettings value={draft} onChange={setDraft} />}
      {tab === 'allergens' && <div className="allergen-panel"><div className="segmented allergen-mode"><button className={allergenMode === 'allergens' ? 'active' : ''} onClick={() => setAllergenMode('allergens')}>Contiene</button><button className={allergenMode === 'mayContain' ? 'active' : ''} onClick={() => setAllergenMode('mayContain')}>Può contenere</button></div><p className="panel-hint">{allergenMode === 'allergens' ? 'Seleziona gli allergeni presenti nella ricetta base.' : 'Indica solo i rischi di contaminazione verificati nel locale.'}</p><div className="allergen-grid">{allergens.map(([id, label]) => <label key={id} className={`allergen-choice ${draft[allergenMode].includes(id) ? 'selected' : ''}`}><input type="checkbox" checked={draft[allergenMode].includes(id)} onChange={() => toggleAllergen(id)} /><Wheat size={18} /><span>{label}</span><span className="choice-mark"><Check size={12} /></span></label>)}</div><label className="confirmation-check"><input type="checkbox" checked={draft.allergensConfirmed} onChange={(event) => setDraft({ ...draft, allergensConfirmed: event.target.checked })} /><CheckCircle2 size={20} /><span>Ingredienti e allergeni base verificati dal gestore.</span></label></div>}
      {tab === 'photos' && <div className="photo-panel"><div className="photo-preview">{image ? <img src={image} alt={draft.name} style={{ objectPosition: photoPosition(draft.photoId) }} /> : <Camera size={48} strokeWidth={1.3} />}{image && <span>{draft.photoId.startsWith('upload-') ? 'La tua foto' : 'Foto illustrativa'}</span>}</div><label className="photo-upload-label"><Upload size={20} /><span><strong>{uploading ? 'Caricamento…' : 'Carica la tua foto'}</strong><small>JPG, PNG, WebP · fino a 5 MB</small></span><Plus size={18} /><input type="file" aria-label="Carica foto prodotto" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(event) => void upload(event.target.files?.[0])} /></label>{uploadError && <p className="error-text" role="alert">{uploadError}</p>}<div className="library-heading"><h3>Oppure scegli dalla libreria</h3><span>{photoAssets.length} foto</span></div><div className="photo-library">{photoAssets.map((asset) => <button key={asset.id} aria-label={`Usa foto ${asset.id}`} className={draft.photoId === asset.id ? 'selected' : ''} onClick={() => setDraft({ ...draft, photoId: asset.id })}><img src={`/food/${asset.file}`} alt={asset.title} loading="lazy" />{draft.photoId === asset.id && <span><Check size={14} /></span>}</button>)}</div></div>}
    </div>
    {optionIssue && <p className="error-text editor-option-error" role="alert">{optionIssue}</p>}
    <footer className="editor-actions"><span><CheckCircle2 size={16} />{draft.enabled ? 'Prodotto attivo' : 'Prodotto disattivato'}</span><button className="primary" disabled={!draft.name.trim() || !validPrice || uploading || Boolean(optionIssue)} onClick={() => onSave({ ...draft, priceCents: cents })}><Check size={18} />Applica modifiche</button></footer>
  </Modal>;
}
