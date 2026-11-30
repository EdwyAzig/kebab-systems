'use client';

import type { MenuPhoto, OptionGroup } from '../lib/catalog';
import { accompanimentPhoto } from '../lib/kebab-preview';
import { photo } from '../lib/photos';

export default function MenuPhotoPicker({ value, groups, onChange }: { value: MenuPhoto; groups: OptionGroup[]; onChange: (value: MenuPhoto) => void }) {
  return <div className="menu-photo-picker"><p>Scegli cosa mostrare nella foto della scheda. Le scelte del cliente restano quelle configurate nelle opzioni.</p>{(['side', 'drink'] as const).map(kind => {
    const options = groups.find(group => group.id === kind && group.enabled !== false)?.options.filter(option => option.enabled !== false) ?? [];
    if (!options.length) return null;
    return <fieldset key={kind}><legend>{kind === 'side' ? 'Contorno nella foto' : 'Bevanda nella foto'}</legend><div className="meal-photo-choices"><button type="button" aria-pressed={value[kind] === null} onClick={() => onChange({ ...value, [kind]: null })}>Non mostrare</button>{options.map(option => <button key={option.id} type="button" aria-pressed={value[kind] === option.id} onClick={() => onChange({ ...value, [kind]: option.id })}><img src={option.photoId ? photo(option.photoId) ?? accompanimentPhoto(option.id, kind) : accompanimentPhoto(option.id, kind)} alt="" /><span>{option.name}</span></button>)}</div></fieldset>;
  })}</div>;
}
