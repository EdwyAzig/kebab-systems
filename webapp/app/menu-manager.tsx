'use client';

import { useState } from 'react';
import { Camera, Check, CheckCircle2, CirclePlus, LayoutGrid, Plus, Search, SlidersHorizontal, Utensils, Wheat, X } from 'lucide-react';
import { categories, catalogProducts, configuredProduct, euro } from '../lib/catalog';
import type { Settings } from '../lib/catalog';

import { searchMenu } from '../lib/menu-search';
import FoodIcon from './ui/food-icon';
import Modal from './ui/modal';
import ProductBoard from './product-preview';
import { productMealEnabled, setProductMeal } from '../lib/product-meal';
import { soldOutToday } from '../lib/stock';
import { initialSelections } from '../lib/option-config';
import './menu-manager.css';
import MealCreator from './meal-creator';

export default function MenuManager({ value, published, stockBusy, onStock, onChange, onEdit, onCreate }: {
  value: Settings; published: Settings; stockBusy: Set<string>; onStock: (id: string, soldOut: boolean) => void;
  onChange: (value: Settings) => void;
  onEdit: (id: string, tab?: 'product' | 'photos') => void;
  onCreate: (categoryId: string, name: string) => void;
}) {
  const [category, setCategory] = useState('pizza');
  const [query, setQuery] = useState('');
  const [onlyMine, setOnlyMine] = useState(false);
  const [creating, setCreating] = useState(false);
  const [creatingMeal, setCreatingMeal] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState('pizza');
  const [mealError, setMealError] = useState('');
  const allProducts = catalogProducts(value);
  const isVisible = (id: string, categoryId: string) => value.products[id].enabled && value.enabledCategories.includes(categoryId);
  const selectedCategory = categories.find((item) => item.id === category);
  const categoryEnabled = value.enabledCategories.includes(category);
  const matches = searchMenu(value, query, category).filter((item) => !onlyMine || isVisible(item.id, item.categoryId));
  const menuCount = allProducts.filter((item) => isVisible(item.id, item.categoryId)).length;

  function createProduct() {
    setCustomName(query.trim().slice(0, 80));
    setCustomCategory(category === 'all' ? 'pizza' : category);
    setCreating(true);
  }
  function toggleCategory() {
    onChange({ ...value, enabledCategories: categoryEnabled ? value.enabledCategories.filter((id) => id !== category) : [...value.enabledCategories, category] });
  }
  function toggleProduct(id: string, categoryId: string) {
    const enabled = !value.products[id].enabled;
    onChange({ ...value,
      products: { ...value.products, [id]: { ...value.products[id], enabled } },
      // An explicit add also opens the category; saved recipes remain untouched.
      enabledCategories: enabled && !value.enabledCategories.includes(categoryId) ? [...value.enabledCategories, categoryId] : value.enabledCategories,
    });
  }

  return <section className="menu-manager" aria-label="Composizione del menù">
    {creatingMeal && <MealCreator settings={value} onClose={() => setCreatingMeal(false)} onCreate={next => { onChange(next); setCreatingMeal(false); setCategory('menus'); setQuery(''); setOnlyMine(true); }} />}
    <div className="menu-manager-intro"><div><h2>Dal tuo menù al sito, in pochi tocchi.</h2><p>Scegli una categoria, trova il prodotto e rendilo tuo.</p></div><span className="menu-count"><CheckCircle2 size={18} /><strong>{menuCount}</strong> nel tuo menù</span></div>
    <nav className="menu-category-grid" aria-label="Categorie dei prodotti">
      <button className={`menu-category ${category === 'all' ? 'selected' : ''}`} aria-pressed={category === 'all'} onClick={() => setCategory('all')}><LayoutGrid size={34} /><strong>Tutti</strong><span>{allProducts.length} prodotti</span></button>
      {categories.map((item) => <button key={item.id} className={`menu-category ${category === item.id ? 'selected' : ''}`} aria-pressed={category === item.id} onClick={() => setCategory(item.id)}><FoodIcon id={item.icon} size={38} /><strong>{item.name}</strong><span>{allProducts.filter((product) => product.categoryId === item.id).length} prodotti</span>{value.enabledCategories.includes(item.id) && <Check className="menu-category-check" size={14} aria-label="Categoria attiva" />}</button>)}
    </nav>
    <div className="menu-library-panel">
      <div className="menu-library-tools"><label className="menu-library-search"><Search size={22} /><input aria-label="Cerca un prodotto da inserire" placeholder="Es. pizza alla diavola" value={query} onChange={(event) => setQuery(event.target.value)} />{query && <button aria-label="Svuota ricerca prodotti" onClick={() => setQuery('')}><X size={18} /></button>}</label><button className="secondary" onClick={createProduct}><Plus size={20} />Prodotto tuo</button><button className="primary" onClick={() => setCreatingMeal(true)}><Utensils size={20} />Aggiungi menù</button></div>
      <div className="menu-library-filters"><div className="segmented"><button className={!onlyMine ? 'active' : ''} aria-pressed={!onlyMine} onClick={() => setOnlyMine(false)}>Tutti i prodotti</button><button className={onlyMine ? 'active' : ''} aria-pressed={onlyMine} onClick={() => setOnlyMine(true)}>Nel mio menù</button></div>{selectedCategory && <button className={`menu-category-toggle ${categoryEnabled ? 'enabled' : ''}`} aria-pressed={categoryEnabled} onClick={toggleCategory}>{categoryEnabled ? <CheckCircle2 size={18} /> : <CirclePlus size={18} />}{categoryEnabled ? 'Categoria attiva' : 'Attiva categoria'}</button>}</div>
      <div className="menu-results-heading"><h3>{query.trim() ? 'Risultati della ricerca' : selectedCategory?.name ?? 'Tutti i prodotti'}</h3><span role="status" aria-live="polite">{matches.length} {matches.length === 1 ? 'prodotto' : 'prodotti'}</span></div>
      {selectedCategory && !categoryEnabled && <p className="menu-category-notice">Categoria spenta: i suoi prodotti sono nascosti ai clienti. Aggiungendo un prodotto la riattivi.</p>}
      <div className="menu-model-grid">{matches.map((product) => {
        const item = configuredProduct(value, product.id)!;

        const live = published.products[product.id];
        const soldOut = soldOutToday(live?.soldOutOn);
        const visible = isVisible(product.id, product.categoryId);
        return <article className={`menu-model-card ${visible ? 'in-menu' : ''}`} key={product.id}>
          <button className="menu-model-image" aria-label={`Modifica ${item.name}`} onClick={() => onEdit(product.id)}><ProductBoard product={item} selections={initialSelections(item.optionGroups)} catalogPhoto /><span className={`menu-model-badge ${visible ? 'active' : ''}`}>{visible ? <><Check size={14} />Nel menù</> : item.enabled ? 'Categoria spenta' : 'Da aggiungere'}</span></button>
          <div className="menu-model-content"><div className="menu-model-title"><h4>{item.name}</h4><strong>{euro(item.priceCents)}</strong></div><p className="menu-public-price">{live?.enabled && published.enabledCategories.includes(product.categoryId) ? `Sul menù: ${euro(live.priceCents)}${soldOut ? ' · Esaurito oggi' : ''}` : 'Non ancora pubblicato'}</p><p className="menu-model-ingredients">{item.ingredients || 'La tua ricetta'}</p><span className="menu-model-photo-note">{item.photoId.startsWith('upload-') ? <><Camera size={14} />La tua foto</> : <><Camera size={14} />Foto illustrativa</>}</span>
            <div className="menu-model-actions"><button className="secondary" aria-label={`Modifica scheda ${item.name}`} onClick={() => onEdit(product.id)}><SlidersHorizontal size={17} />Modifica</button><button className="menu-photo-button" aria-label={`Cambia foto ${item.name}`} title="Cambia foto" onClick={() => onEdit(product.id, 'photos')}><Camera size={19} /></button><button className={`menu-add-button ${item.enabled ? 'added' : ''}`} aria-pressed={item.enabled} aria-label={`${item.enabled ? 'Rimuovi dal' : 'Aggiungi al'} menù ${item.name}`} title={item.enabled ? 'Rimuovi dal menù' : 'Aggiungi al menù'} onClick={() => toggleProduct(product.id, product.categoryId)}>{item.enabled ? <Check size={20} /> : <Plus size={20} />}</button></div>
            {live?.enabled && <button className="secondary stock-toggle" disabled={stockBusy.has(product.id)} onClick={() => onStock(product.id, !soldOut)}>{stockBusy.has(product.id) ? 'Aggiornamento…' : soldOut ? 'Rendi disponibile' : 'Esaurito per oggi'}</button>}
            {!['menus', 'drinks'].includes(product.categoryId) && <button className="secondary menu-create-meal" role="switch" aria-label={`Consenti menù per ${item.name}`} aria-checked={productMealEnabled(item)} onClick={() => { try { onChange(setProductMeal(value, product.id, !productMealEnabled(item))); setMealError(''); } catch (error) { setMealError(error instanceof Error ? error.message : 'Controlla gli abbinamenti.'); } }}><Utensils size={16} />Menù {productMealEnabled(item) ? 'consentito' : 'non consentito'}</button>}
            <span className={`menu-model-allergens ${item.allergensConfirmed ? 'confirmed' : ''}`}><Wheat size={14} />{item.allergensConfirmed ? 'Allergeni verificati' : 'Allergeni da verificare'}</span>
          </div>
        </article>;
      })}<button className="menu-create-card" onClick={createProduct}><span><Plus size={30} /></span><strong>{matches.length ? 'Manca il tuo prodotto?' : 'Crea il tuo prodotto'}</strong><small>Nome, ricetta e foto tuoi</small></button></div>
      {matches.length === 0 && <div className="menu-search-empty"><Search size={20} /><p>Nessun prodotto trovato.{category !== 'all' ? ' Prova anche nelle altre categorie.' : ' Prova con un altro nome.'}</p><button className="text-button" onClick={() => { setCategory('all'); setQuery(''); setOnlyMine(false); }}>Mostra tutti</button></div>}
      {mealError && <p className="error-text" role="alert">{mealError}</p>}
      <p className="menu-library-note">Modelli e prezzi di esempio. Controlla ricetta e allergeni, poi pubblica sul menù. Esaurito per oggi si applica subito e si riattiva domani.</p>
    </div>
    {creating && <Modal title="Un prodotto tutto tuo" icon={Plus} onClose={() => setCreating(false)}><form className="menu-create-form" onSubmit={(event) => { event.preventDefault(); setCreating(false); onCreate(customCategory, customName.trim()); }}><label className="field">Nome del prodotto<input autoFocus maxLength={80} value={customName} placeholder="Es. Pizza della casa" onChange={(event) => setCustomName(event.target.value)} required /></label><fieldset><legend>Categoria</legend><div className="menu-create-categories">{categories.map((item) => <button type="button" key={item.id} className={customCategory === item.id ? 'selected' : ''} aria-pressed={customCategory === item.id} onClick={() => setCustomCategory(item.id)}><FoodIcon id={item.icon} size={27} />{item.name}</button>)}</div></fieldset><button className="primary full" type="submit" disabled={!customName.trim()}><Plus size={19} />Prepara la scheda</button></form></Modal>}
  </section>;
}
