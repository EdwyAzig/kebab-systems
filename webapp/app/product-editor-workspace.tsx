'use client';

import { useState } from 'react';
import { Check, CheckCircle2, ImageIcon, SlidersHorizontal, Wheat, FileText, Plus, Upload, Camera, Search, Eye, Undo2, CircleAlert, X } from 'lucide-react';
import { allergens, euro, products, catalogProducts } from '../lib/catalog';
import type { AllergenId, ProductOverride, Product, Settings } from '../lib/catalog';
import { applyMenuEdit, resolveFriesGroup, resolveFriesPhoto } from '../lib/menu-editing';
import type { MenuEdit } from '../lib/menu-editing';
import { CopyChoices, FriesPackagingPicker } from './visual-option-settings';
import { photo, photoAssets } from '../lib/photos';
import Modal from './ui/modal';
import OptionSettings from './option-settings';
import ProductBoard from './product-preview';
import MenuPhotoPicker from './menu-photo-picker';
import { menuPhotoSelections } from '../lib/meal-builder';
import './meal-creator.css';
import { initialSelections, optionConfigurationIssue } from '../lib/option-config';
import { configureProductMeal, productMealEnabled } from '../lib/product-meal';
import { resolveDrinkAvailability } from '../lib/drink-availability';
import './product-editor.css';

type Tab = 'product' | 'options' | 'allergens' | 'photos';
const tabs = [['product', 'Prodotto', FileText], ['options', 'Opzioni', SlidersHorizontal], ['allergens', 'Allergeni', Wheat], ['photos', 'Foto', ImageIcon]] as const;
const sectionCopy = {
  product: ['Le informazioni essenziali', 'Nome, prezzo e ricetta del tuo prodotto.'],
  options: ['Le scelte del cliente', 'Scegli una sezione. Modifica nomi e supplementi direttamente nelle righe.'],
  allergens: ['Ingredienti chiari, scelte sicure', 'Indica gli allergeni della tua ricetta e verifica la scheda.'],
  photos: ['Una foto che lo racconta', 'Carica la tua fotografia o scegli un’immagine dalla libreria.'],
};

export default function ProductEditor({ id, categoryId, settings, value, publishedPrice, initialTab = 'product', onClose, onSave }: {
  id: string; categoryId?: string; settings: Settings; value: ProductOverride; publishedPrice?: number; initialTab?: Tab; onClose: () => void; onSave: (value: ProductOverride, edit: MenuEdit) => void;
}) {
  const [draft, setDraft] = useState<ProductOverride>(() => structuredClone(value));
  const [price, setPrice] = useState((value.priceCents / 100).toFixed(2));
  const [tab, setTab] = useState<Tab>(initialTab);
  const [allergenMode, setAllergenMode] = useState<'allergens' | 'mayContain'>('allergens');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [photoQuery, setPhotoQuery] = useState('');
  const [photoFilter, setPhotoFilter] = useState('all');
  const [showPreview, setShowPreview] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [packaging, setPackaging] = useState(settings.friesPackaging ?? 'both');
  const [copies, setCopies] = useState<Record<string, string[]>>({});
  const [copyPrices, setCopyPrices] = useState(false);
  const [drinkDetails, setDrinkDetails] = useState(false);
  const [mealError, setMealError] = useState('');
  const edit: MenuEdit = { friesPackaging: packaging, copies, copyPrices };
  const cents = Math.round(Number(price.replace(',', '.')) * 100);
  const validPrice = Number.isSafeInteger(cents) && cents >= 50 && cents <= 10000;
  const displayDraft = { ...draft, optionGroups: draft.optionGroups.map(group => resolveFriesGroup(group, packaging)) };
  const editedMenu = applyMenuEdit(settings, id, { ...draft, priceCents: cents }, edit);
  const affectedIds = [...new Set(Object.values(copies).flat())];
  const copyIssue = affectedIds.map(targetId => {
    const target = editedMenu.products[targetId];
    if (!target) return null;
    return target.optionGroups.length > 12 ? `${target.name}: massimo 12 sezioni.` : optionConfigurationIssue(target.optionGroups.map(group => resolveFriesGroup(group, packaging)), target.priceCents) && `Controlla le scelte copiate su ${target.name}.`;
  }).find(Boolean);
  const packagingIssue = packaging !== (settings.friesPackaging ?? 'both') && Object.values(editedMenu.products).find(target => optionConfigurationIssue(target.optionGroups.map(group => resolveFriesGroup(group, packaging)), target.priceCents));
  const optionIssue = optionConfigurationIssue(displayDraft.optionGroups, cents) ?? copyIssue ?? (packagingIssue ? `Controlla le patatine in ${packagingIssue.name}.` : null);
  const canApply = Boolean(draft.name.trim() && validPrice && !uploading && !optionIssue);
  const changed = JSON.stringify(draft) !== JSON.stringify(value) || cents !== value.priceCents || packaging !== (settings.friesPackaging ?? 'both') || affectedIds.length > 0;
  const previewSettings = { ...settings, products: { ...settings.products, [id]: draft } };
  const activeGroups = displayDraft.optionGroups.filter(group => group.enabled !== false).map(group => resolveDrinkAvailability(group, previewSettings, catalogProducts(settings)));
  const previewProduct: Product = { id, categoryId: categoryId ?? products.find(product => product.id === id)?.categoryId ?? 'specialties', ...draft, photoId: resolveFriesPhoto(draft.photoId, packaging), priceCents: validPrice ? cents : value.priceCents, optionGroups: activeGroups };
  const copyTargets = catalogProducts(settings).filter(product => product.id !== id).map(product => ({ ...product, ...settings.products[product.id], photoId: resolveFriesPhoto(settings.products[product.id].photoId, packaging) }));
  const previewSelections = initialSelections(previewProduct.optionGroups);
  const previewTotal = cents + activeGroups.reduce((sum, group) => sum + group.options.filter(option => option.enabled !== false && previewSelections[group.id]?.includes(option.id)).reduce((total, option) => total + option.priceCents, 0), 0);
  const image = photo(draft.photoId);
  const visiblePhotos = photoAssets.filter(asset => `${asset.title} ${asset.id}`.toLowerCase().includes(photoQuery.toLowerCase()) && (photoFilter === 'all' || photoFilter === 'pizza' ? photoFilter === 'all' || asset.id.includes('pizza') : photoFilter === 'kebab' ? /kebab|wrap|sandwich|falafel/.test(asset.id) : /cola|ayran|water|juice/.test(asset.id)));
  function toggleAllergen(allergenId: AllergenId) {
    setDraft({ ...draft, allergensConfirmed: false, [allergenMode]: draft[allergenMode].includes(allergenId) ? draft[allergenMode].filter(item => item !== allergenId) : [...draft[allergenMode], allergenId] });
  }
  function reset() { setDraft(structuredClone(value)); setPrice((value.priceCents / 100).toFixed(2)); setUploadError(''); setPackaging(settings.friesPackaging ?? 'both'); setCopies({}); setCopyPrices(false); }
  function apply() { if (canApply) onSave({ ...draft, name: draft.name.trim(), priceCents: cents }, edit); }
  async function upload(file?: File) {
    if (!file || uploading) return;
    setUploadError('');
    if (file.size > 5 * 1024 * 1024) { setUploadError('Scegli una foto fino a 5 MB.'); return; }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setUploadError('Scegli una foto JPG, PNG o WebP.'); return; }
    setUploading(true);
    try {
      const response = await fetch('/api/photos', { method: 'POST', headers: { 'Content-Type': file.type }, body: file });
      const result = await response.json() as { id: string; error?: string };
      if (!response.ok) throw new Error(result.error ?? 'Caricamento non riuscito.');
      setDraft(current => ({ ...current, photoId: result.id }));
    } catch (error) { setUploadError(error instanceof Error ? error.message : 'Caricamento non riuscito.'); }
    finally { setUploading(false); }
  }
  return <Modal title={`Modifica ${draft.name.trim() || 'prodotto'}`} onClose={onClose} wide icon={SlidersHorizontal} className="editor-modal editor-workspace">
    <div className="editor-shell" onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); apply(); } }}>
      <div className="editor-navigation"><nav aria-label="Sezioni scheda prodotto">{tabs.map(([key, label, Icon]) => <button key={key} className={tab === key ? 'selected' : ''} aria-pressed={tab === key} onClick={() => setTab(key)}><Icon size={19} /><span>{label}</span>{key === 'options' && <small>{activeGroups.length}</small>}{key === 'allergens' && draft.allergensConfirmed && <CheckCircle2 size={14} />}</button>)}</nav><button className="editor-preview-toggle" aria-pressed={showPreview} onClick={() => setShowPreview(!showPreview)}><Eye size={19} /><span>Anteprima</span></button></div>
      <div className="editor-body">
        <main className={`editor-main editor-section-${tab} ${categoryId === 'drinks' ? 'editor-drink' : ''}`}><header className="editor-section-heading"><h3>{sectionCopy[tab][0]}</h3><p>{sectionCopy[tab][1]}</p></header>
          <section className="editor-panel" hidden={tab !== 'product'} aria-label="Informazioni prodotto">
            {categoryId === 'drinks' && <><div className="drink-product-basics"><div>{image ? <img src={image} alt={draft.name} /> : <ImageIcon size={54} />}</div><div><div className="visual-yes-no" role="group" aria-label="Offri questa bevanda"><button aria-pressed={draft.enabled} onClick={() => setDraft({ ...draft, enabled: true })}><Check size={16} />Sì</button><button aria-pressed={!draft.enabled} onClick={() => setDraft({ ...draft, enabled: false })}><X size={16} />No</button></div><label className="visual-price"><span>€</span><input aria-label="Prezzo in euro" inputMode="decimal" value={price} onChange={event => setPrice(event.target.value)} /></label>{!validPrice && <small className="error-text">Da 0,50 € a 100 €</small>}{draft.optionGroups.some(group => group.id === 'size') && <button className="secondary" onClick={() => setTab('options')}><SlidersHorizontal size={17} />Formati</button>}</div></div><p className="drink-availability-help">No nasconde questa bevanda anche dagli abbinamenti di tutti i prodotti. Applica la scheda e salva le modifiche al menù.</p><button className="text-button drink-details-toggle" aria-expanded={drinkDetails} onClick={() => setDrinkDetails(!drinkDetails)}><FileText size={17} />Dettagli prodotto</button></>}
            {(categoryId !== 'drinks' || drinkDetails) && <>
            <div className="product-basics"><label className="field editor-name-field">Nome del prodotto<input maxLength={80} value={draft.name} placeholder="Es. Kebap della casa" onChange={event => setDraft({ ...draft, name: event.target.value })} /></label><label className="field editor-price-field">Prezzo base<span className="editor-base-price"><span>€</span><input aria-label="Prezzo in euro" inputMode="decimal" value={price} onChange={event => setPrice(event.target.value)} /></span>{!validPrice && <small className="error-text">Da 0,50 € a 100 €</small>}</label></div>
            <label className="editor-availability"><span><strong>Presente nel menù</strong><small>Mostra questo prodotto nella sua categoria.</small></span><span className="compact-switch"><input type="checkbox" aria-label="Prodotto presente nel menù" checked={draft.enabled} onChange={event => setDraft({ ...draft, enabled: event.target.checked })} /><span /></span></label>
            {!['menus', 'drinks'].includes(categoryId ?? '') && <div className="editor-meal-permission"><div><strong>Consenti menù</strong><p>Il cliente può aggiungere contorno e bevanda a questo prodotto, oppure scegliere No grazie.</p><small>In Opzioni scegli abbinamenti disponibili e prezzi.</small></div><button type="button" role="switch" aria-label="Consenti menù per questo prodotto" aria-checked={productMealEnabled(draft)} onClick={() => { try { setDraft(configureProductMeal(draft, !productMealEnabled(draft), settings.products['wrap-classic']?.optionGroups)); setMealError(''); } catch (error) { setMealError(error instanceof Error ? error.message : 'Controlla gli abbinamenti.'); } }}>{productMealEnabled(draft) ? <Check size={17} /> : <Plus size={17} />}{productMealEnabled(draft) ? 'Consentito' : 'Non consentito'}</button></div>}
            {mealError && <p className="error-text" role="alert">{mealError}</p>}
            <label className="field">Descrizione breve<textarea aria-label="Descrizione breve" rows={3} maxLength={350} value={draft.description} placeholder="Una frase per far venire voglia di assaggiarlo." onChange={event => setDraft({ ...draft, description: event.target.value })} /><small>{draft.description.length}/350</small></label>
            <label className="field">Ingredienti della ricetta<textarea aria-label="Ingredienti della ricetta" rows={3} maxLength={600} value={draft.ingredients} placeholder="Es. carne kebab, insalata, pomodoro, cipolla e salsa yogurt." onChange={event => setDraft({ ...draft, ingredients: event.target.value, allergensConfirmed: false })} /><small>{draft.ingredients.length}/600</small></label>
            <button className="editor-next-section" onClick={() => setTab('options')}><SlidersHorizontal size={21} /><span><strong>Personalizzazioni del cliente</strong><small>Formati, ingredienti, extra e menù</small></span><Plus size={18} /></button>
            </>}
          </section>
          <section className="editor-panel" hidden={tab !== 'options'} aria-label="Opzioni prodotto">{categoryId === 'fries' && <FriesPackagingPicker value={packaging} onChange={setPackaging} />}<OptionSettings value={{ ...displayDraft, priceCents: validPrice ? cents : value.priceCents }} categoryId={categoryId} settings={previewSettings} friesPackaging={packaging} onPackaging={setPackaging} onChange={next => setDraft({ ...next, allergensConfirmed: JSON.stringify(next.optionGroups) === JSON.stringify(draft.optionGroups) ? next.allergensConfirmed : false })} renderCopy={groupId => <CopyChoices key={groupId} groupId={groupId} categoryId={categoryId} targets={copyTargets} selected={copies[groupId] ?? []} copyPrices={copyPrices} onPrices={setCopyPrices} onChange={ids => setCopies({ ...copies, [groupId]: ids })} />} /></section>
          <section className="editor-panel" hidden={tab !== 'allergens'} aria-label="Allergeni prodotto"><div className="editor-allergen-mode"><button className={allergenMode === 'allergens' ? 'selected' : ''} aria-pressed={allergenMode === 'allergens'} onClick={() => setAllergenMode('allergens')}>Contiene <small>{draft.allergens.length}</small></button><button className={allergenMode === 'mayContain' ? 'selected' : ''} aria-pressed={allergenMode === 'mayContain'} onClick={() => setAllergenMode('mayContain')}>Può contenere <small>{draft.mayContain.length}</small></button></div><div className="editor-allergen-grid">{allergens.map(([key, label]) => <label key={key} className={draft[allergenMode].includes(key) ? 'selected' : ''}><input type="checkbox" checked={draft[allergenMode].includes(key)} onChange={() => toggleAllergen(key)} /><Wheat size={19} /><span>{label}</span><Check size={15} /></label>)}</div><label className="editor-confirmation"><input type="checkbox" checked={draft.allergensConfirmed} onChange={event => setDraft({ ...draft, allergensConfirmed: event.target.checked })} /><CheckCircle2 size={23} /><span><strong>Ho verificato ingredienti e allergeni</strong><small>La verifica riguarda la ricetta base del locale.</small></span></label></section>
          <section className="editor-panel" hidden={tab !== 'photos'} aria-label="Foto prodotto">
            {categoryId === 'menus' && <div className="menu-photo-editor"><h4>Composizione del menù</h4><MenuPhotoPicker value={draft.menuPhoto ?? { side: menuPhotoSelections(previewProduct).side?.[0] ?? null, drink: menuPhotoSelections(previewProduct).drink?.[0] ?? null }} groups={activeGroups} onChange={menuPhoto => setDraft({ ...draft, menuPhoto })} /></div>}
            <label className={`editor-upload ${dragging ? 'dragging' : ''}`} onDragOver={event => event.preventDefault()} onDragEnter={() => setDragging(true)} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); void upload(event.dataTransfer.files[0]); }}><span className="upload-symbol"><Upload size={26} /></span><strong>{uploading ? 'Caricamento della foto…' : 'Carica o trascina la tua foto'}</strong><small>JPG, PNG o WebP · fino a 5 MB</small><input type="file" aria-label="Carica foto prodotto" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={event => { void upload(event.target.files?.[0]); event.target.value = ''; }} /></label>
            {uploadError && <p className="editor-inline-error" role="alert"><CircleAlert size={18} />{uploadError}</p>}
            <div className="editor-photo-heading"><h4>Libreria immagini</h4>{image && <button className="text-button" onClick={() => setDraft({ ...draft, photoId: 'own-photo' })}>Rimuovi foto</button>}</div>
            <label className="editor-search"><Search size={18} /><input aria-label="Cerca nella libreria foto" placeholder="Cerca pizza, panino, falafel…" value={photoQuery} onChange={event => setPhotoQuery(event.target.value)} />{photoQuery && <button aria-label="Svuota ricerca foto" onClick={() => setPhotoQuery('')}><X size={16} /></button>}</label>
            <div className="photo-filter-chips">{[['all', 'Tutte'], ['pizza', 'Pizze'], ['kebab', 'Kebab e falafel'], ['drinks', 'Bibite']].map(([key, label]) => <button key={key} aria-pressed={photoFilter === key} className={photoFilter === key ? 'selected' : ''} onClick={() => setPhotoFilter(key)}>{label}</button>)}</div>
            <div className="editor-photo-grid">{visiblePhotos.map(asset => <button key={asset.id} className={draft.photoId === asset.id ? 'selected' : ''} aria-label={`Usa foto ${asset.id}`} aria-pressed={draft.photoId === asset.id} onClick={() => setDraft({ ...draft, photoId: asset.id })}><img src={`/food/${asset.file}`} alt={asset.title} loading="lazy" />{draft.photoId === asset.id && <span><Check size={15} /></span>}</button>)}</div>{visiblePhotos.length === 0 && <p className="editor-empty-hint">Nessuna foto trovata. Prova un altro nome o carica la tua.</p>}
          </section>
        </main>
        <aside className={`editor-preview ${showPreview ? 'is-expanded' : ''}`} aria-label="Anteprima del prodotto"><div className="editor-preview-heading"><span><Eye size={17} />Anteprima cliente</span><small>Scelte di base</small></div><div className="editor-preview-card"><div className="editor-live-stage"><ProductBoard product={previewProduct} selections={previewSelections} catalogPhoto /></div><div className="editor-preview-description"><strong>{draft.name || 'Il tuo prodotto'}</strong><span title="Totale con le scelte di base">{validPrice && Number.isSafeInteger(previewTotal) ? euro(previewTotal) : 'Da controllare'}</span><p>{draft.description || draft.ingredients || 'La tua ricetta, il tuo stile.'}</p></div></div><button className="editor-change-photo" onClick={() => setTab('photos')}><Camera size={18} />Cambia foto</button><div className="editor-preview-status"><span className={draft.enabled ? 'is-active' : ''}><CheckCircle2 size={17} />{draft.enabled ? 'Nel menù' : 'Disattivato'}</span><button className={draft.allergensConfirmed ? 'is-active' : ''} onClick={() => setTab('allergens')}><Wheat size={17} />{draft.allergensConfirmed ? 'Allergeni verificati' : 'Allergeni da verificare'}</button></div><p className="editor-preview-note">{draft.photoId.startsWith('upload-') ? 'Foto del locale.' : 'Immagine illustrativa.'} L’anteprima segue le opzioni incluse di base.</p></aside>
      </div>
      {optionIssue && <button className="editor-validation" role="alert" onClick={() => setTab('options')}><CircleAlert size={18} /><span>{optionIssue}</span><strong>Controlla opzioni</strong></button>}
      <footer className="editor-workspace-actions"><div><span className={changed ? 'has-changes' : ''}><CheckCircle2 size={17} />{changed ? 'Modifiche in bozza' : 'Scheda aggiornata'}</span><small>{publishedPrice === undefined ? 'Non ancora pubblicato' : `Prezzo sul menù: ${euro(publishedPrice)}`} · Pubblica dal menù per renderlo visibile.</small></div><button className="editor-reset" disabled={!changed || uploading} onClick={reset} aria-label="Ripristina scheda prodotto"><Undo2 size={18} /><span>Ripristina</span></button><button className="primary" disabled={!canApply} onClick={apply}><Check size={19} />Salva bozza</button></footer>
    </div>
  </Modal>;
}
