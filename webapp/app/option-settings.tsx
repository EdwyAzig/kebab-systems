'use client';

import { Check, ChevronDown, Plus, SlidersHorizontal, Trash2, Wheat, Palette } from 'lucide-react';
import { allergens } from '../lib/catalog';
import type { Option, OptionGroup, ProductOverride } from '../lib/catalog';
import { groupKinds, groupIcon, initialSelections, isFixedGroup, newOptionGroup, optionIcons } from '../lib/option-config';
import type { GroupKind } from '../lib/option-config';
import FoodIcon from './ui/food-icon';

export default function OptionSettings({ value, onChange }: { value: ProductOverride; onChange: (value: ProductOverride) => void }) {
  function change(groups: OptionGroup[]) { onChange({ ...value, allergensConfirmed: false, optionGroups: groups }); }
  function updateGroup(index: number, patch: Partial<OptionGroup>) {
    const group = { ...value.optionGroups[index], ...patch };
    group.defaults = initialSelections([group])[group.id];
    change(value.optionGroups.map((item, i) => i === index ? group : item));
  }
  function updateOption(index: number, optionIndex: number, patch: Partial<Option>) {
    const group = value.optionGroups[index];
    updateGroup(index, { options: group.options.map((item, i) => i === optionIndex ? { ...item, ...patch } : item) });
  }
  function addOption(index: number) {
    const group = value.optionGroups[index];
    const option: Option = { id: `option-${crypto.randomUUID()}`, name: group.id === 'vegetables' ? 'Nuova verdura' : 'Nuova scelta', icon: groupIcon(group.id), priceCents: 0, allergens: [], enabled: true };
    updateGroup(index, { options: [...group.options, option], max: group.max > 1 && group.max === group.options.length ? Math.min(40, group.max + 1) : group.max });
  }
  function addGroup(kind: GroupKind) { change([...value.optionGroups, newOptionGroup(kind)]); }
  function normalAndMaxi(index: number) {
    const group = value.optionGroups[index];
    const normal = group.options.find((option) => ['medium', 'normal'].includes(option.id));
    const maxi = group.options.find((option) => ['large', 'maxi'].includes(option.id));
    const normalId = normal?.id ?? 'normal'; const maxiId = maxi?.id ?? 'maxi';
    updateGroup(index, { enabled: true, min: 1, max: 1, defaults: [group.defaults.includes(maxiId) ? maxiId : normalId], options: [
      { id: normalId, name: 'Normale', priceCents: 0, allergens: [], ...normal, enabled: true, icon: 'kebab' },
      { id: maxiId, name: 'Maxi', priceCents: 200, allergens: [], ...maxi, enabled: true, icon: 'kebab' },
    ].map((option, i) => ({ ...option, name: i === 0 ? 'Normale' : 'Maxi' })) });
  }
  return <div className="option-settings flexible-options">
    <p className="panel-hint">Le scelte sono quelle del tuo locale. Un solo formato? Disattiva Formati.</p>
    {value.optionGroups.map((group, groupIndex) => {
      const available = group.options.filter((option) => option.enabled !== false);
      const enabled = group.enabled !== false;
      return <details className={`option-setting-group ${enabled ? '' : 'group-disabled'}`} key={group.id}>
        <summary><span className="setting-group-icon"><FoodIcon id={groupIcon(group.id)} size={25} /></span><strong>{group.name}</strong><small>{!enabled ? 'Non offerto' : isFixedGroup(group) ? 'Ricetta fissa' : `${available.length} ${available.length === 1 ? 'scelta' : 'scelte'}`}</small><ChevronDown size={17} /></summary>
        <div>
          <label className="group-enabled"><input type="checkbox" checked={enabled} onChange={(event) => updateGroup(groupIndex, { enabled: event.target.checked })} /><span>{group.id === 'size' ? 'Il cliente sceglie il formato' : `Offri ${group.name.toLowerCase()}`}</span></label>
          {group.id === 'size' && <div className="format-shortcuts"><button className="secondary" aria-pressed={!enabled} onClick={() => updateGroup(groupIndex, { enabled: false })}>Formato unico</button><button className="secondary" onClick={() => normalAndMaxi(groupIndex)}>Normale e Maxi</button></div>}
          {enabled ? <>
            <label className="field group-name-field">Nome della sezione<input value={group.name} maxLength={60} aria-label={`Nome sezione ${group.id}`} onChange={(event) => updateGroup(groupIndex, { name: event.target.value })} /></label>
            {isFixedGroup(group) && <p className="fixed-recipe-hint"><Check size={16} />Una sola scelta: inclusa senza selettore.</p>}
            <details className="group-rules"><summary><SlidersHorizontal size={15} />Regole di scelta<ChevronDown size={15} /></summary><div><label>Minimo<input type="number" min="0" max={Math.min(group.max, available.length)} value={group.min} aria-label={`Minimo ${group.id}`} onChange={(event) => updateGroup(groupIndex, { min: Math.max(0, Math.min(Number(event.target.value), group.max, available.length)) })} /></label><label>Massimo<input type="number" min={Math.max(1, group.min)} max="40" value={group.max} aria-label={`Massimo ${group.id}`} onChange={(event) => updateGroup(groupIndex, { max: Math.max(1, group.min, Math.min(40, Number(event.target.value))) })} /></label></div></details>
            {group.id === 'extras' && <button className="text-button free-extras" onClick={() => updateGroup(groupIndex, { options: group.options.map((option) => ({ ...option, priceCents: 0 })) })}><Check size={15} />Rendi tutti gli extra gratuiti</button>}
            <div className="option-column-labels"><span>Disponibile / nome</span><span>Supplemento €</span></div>
            {group.options.map((option, optionIndex) => {
              const selected = group.defaults.includes(option.id);
              const lastRequired = option.enabled !== false && available.length <= Math.max(1, group.min);
              return <div className="setting-option" key={option.id}>
                <div className="setting-option-row">
                  <label className="option-availability"><input type="checkbox" aria-label={`Disponibile ${option.name}`} checked={option.enabled !== false} disabled={lastRequired} onChange={(event) => updateOption(groupIndex, optionIndex, { enabled: event.target.checked })} /><span><Check size={13} /></span></label>
                  <input className="setting-option-name" aria-label={`Nome opzione ${option.name}`} value={option.name} maxLength={60} onChange={(event) => updateOption(groupIndex, optionIndex, { name: event.target.value })} />
                  <label className="option-price"><span>€</span><input type="number" step="0.01" min={group.id === 'size' ? -50 : 0} max="50" aria-label={`Supplemento in euro ${option.name}`} value={option.priceCents / 100} onChange={(event) => updateOption(groupIndex, optionIndex, { priceCents: Math.round(Number(event.target.value) * 100) })} /></label>
                  <button className="remove-option icon-button" aria-label={`Rimuovi ${option.name}`} disabled={lastRequired} onClick={() => updateGroup(groupIndex, { options: group.options.filter((item) => item.id !== option.id), defaults: group.defaults.filter((id) => id !== option.id) })}><Trash2 size={15} /></button>
                </div>
                <div className="option-tools"><details className="option-icon-picker"><summary><FoodIcon id={option.icon ?? option.id} size={23} /><Palette size={13} /><span>Icona</span><ChevronDown size={13} /></summary><div aria-label={`Icona per ${option.name}`}>{optionIcons.map(([id, name]) => <button key={id} aria-label={`Icona ${name} per ${option.name}`} aria-pressed={option.icon === id} onClick={() => updateOption(groupIndex, optionIndex, { icon: id })}><FoodIcon id={id} size={25} /><span>{name}</span></button>)}</div></details>
                  <label className="option-default"><input type={group.max === 1 && group.min > 0 ? 'radio' : 'checkbox'} name={`${group.id}-default`} aria-label={`Preseleziona ${option.name}`} checked={selected} disabled={option.enabled === false || (group.max !== 1 && selected && group.defaults.length <= group.min)} onChange={() => updateGroup(groupIndex, { defaults: group.max === 1 ? (selected && group.min === 0 ? [] : [option.id]) : selected ? group.defaults.filter((id) => id !== option.id) : [...group.defaults.filter((id) => id !== option.id).slice(-(group.max - 1)), option.id] })} />Di base</label>
                </div>
                <details className="option-allergens"><summary><Wheat size={14} />Allergeni{option.allergens.length > 0 && <span>{option.allergens.length}</span>}<ChevronDown size={14} /></summary><div>{allergens.map(([id, label]) => <label key={id}><input type="checkbox" checked={option.allergens.includes(id)} onChange={() => updateOption(groupIndex, optionIndex, { allergens: option.allergens.includes(id) ? option.allergens.filter((item) => item !== id) : [...option.allergens, id] })} />{label}</label>)}</div></details>
              </div>;
            })}
            <button className="secondary add-option" disabled={group.options.length >= 40} onClick={() => addOption(groupIndex)}><Plus size={17} />{group.id === 'size' ? 'Aggiungi formato' : group.id === 'vegetables' ? 'Aggiungi verdura' : 'Aggiungi scelta'}</button>
          </> : <p className="panel-hint group-off-hint">{group.id === 'size' ? 'Il cliente ordina questo prodotto nel formato indicato dal suo nome.' : 'Questa sezione non compare nel prodotto.'}</p>}
        </div>
      </details>;
    })}
    <div className="add-option-group"><h3>Aggiungi una sezione</h3><div>{groupKinds.filter(([id]) => !value.optionGroups.some((group) => group.id === id)).map(([id, name, icon]) => <button className="secondary" key={id} onClick={() => addGroup(id)}><FoodIcon id={icon} size={23} />{name}<Plus size={14} /></button>)}</div>{groupKinds.every(([id]) => value.optionGroups.some((group) => group.id === id)) && <p>Tutte le sezioni disponibili sono già presenti.</p>}</div>
  </div>;
}
