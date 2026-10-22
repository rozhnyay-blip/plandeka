import { useEffect, useState } from 'react';
import { useSearchDeliveryCities, useSearchDeliveryBranches, getSearchDeliveryCitiesQueryKey, getSearchDeliveryBranchesQueryKey, type DeliveryOption } from '@workspace/api-client-react';

function useDebounced(value: string) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), 300);
    return () => clearTimeout(timer);
  }, [value]);
  return debounced;
}

function SearchField({ id, label, value, placeholder, disabled, options, loading, failed, hint, error, onChange, onSelect, retry }: {
  id: string; label: string; value: string; placeholder: string; disabled?: boolean;
  options: DeliveryOption[]; loading: boolean; failed: boolean; hint: string; error?: string;
  onChange: (value: string) => void; onSelect: (option: DeliveryOption) => void; retry: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  return (
    <div className="relative min-w-0" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <label htmlFor={id} className="block text-sm font-bold">{label}</label>
      <input id={id} data-testid={id} role="combobox" aria-expanded={open} aria-controls={`${id}-options`}
        aria-autocomplete="list" aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
        aria-invalid={!!error} aria-describedby={`${id}-hint`}
        value={value} disabled={disabled} placeholder={placeholder} autoComplete="off"
        onFocus={() => setOpen(true)}
        onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1); }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') { setOpen(false); return; }
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault(); setOpen(true);
            const next = e.key === 'ArrowDown' ? Math.min(active + 1, options.length - 1) : Math.max(active - 1, 0);
            setActive(next);
            document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: 'nearest' });
          }
          if (e.key === 'Enter' && open) {
            e.preventDefault();
            if (!loading && active >= 0 && options[active]) { onSelect(options[active]); setOpen(false); setActive(-1); }
          }
        }}
        className="mt-1.5 w-full rounded-sm border-2 border-input bg-card px-3.5 py-3 text-base outline-none focus:border-primary disabled:opacity-60" />
      {open && !disabled && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1 rounded-sm border-2 border-input bg-card shadow-lg">
          {loading ? <p className="p-3 text-sm" role="status">Шукаємо в Новій пошті…</p> : failed ? (
            <div className="p-3 text-sm text-destructive" role="alert">
              Довідник тимчасово недоступний.
              <button type="button" onClick={retry} className="ml-2 underline">Спробувати ще</button>
            </div>
          ) : (
            <>
              <ul id={`${id}-options`} role="listbox" aria-label={label}
                className="overflow-y-auto overscroll-contain touch-pan-y"
                style={{ maxHeight: 'min(18rem, 40dvh)', WebkitOverflowScrolling: 'touch' }}>
                {options.map((option, i) => (
                  <li key={option.ref} role="option" aria-selected={i === active} id={`${id}-${i}`}>
                    <button type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()}
                      onClick={() => { onSelect(option); setOpen(false); setActive(-1); }}
                      className={`w-full border-b border-border px-3 py-3 text-left text-sm hover:bg-primary/10 ${i === active ? 'bg-primary/10' : ''}`}>
                      {option.label}
                    </button>
                  </li>
                ))}
              </ul>
              {!options.length && <p className="p-3 text-sm text-muted-foreground">{hint}</p>}
              {options.length === 100 && <p className="p-3 text-xs text-muted-foreground">Перші 100 результатів. Уточніть номер або вулицю.</p>}
            </>
          )}
        </div>
      )}
      <p id={`${id}-hint`} className={`mt-1 text-xs ${error ? 'font-semibold text-destructive' : 'text-muted-foreground'}`}>
        {error || (disabled ? 'Спочатку оберіть місто зі списку.' : hint)}
      </p>
    </div>
  );
}

export function DeliveryFields({ city, branch, cityError, branchError, onChange }: {
  city: string; branch: string; cityError?: string; branchError?: string;
  onChange: (city: string, branch: string, ready: boolean) => void;
}) {
  const [cityRef, setCityRef] = useState('');
  const cityQuery = useDebounced(city.trim());
  const branchQuery = useDebounced(branch.trim());
  const cityParams = { q: cityQuery };
  const branchParams = { cityRef, q: branchQuery };
  const cities = useSearchDeliveryCities(cityParams, { query: { queryKey: getSearchDeliveryCitiesQueryKey(cityParams), enabled: cityQuery.length >= 2 && !cityRef, staleTime: 300000, retry: 1 } });
  const branches = useSearchDeliveryBranches(branchParams, { query: { queryKey: getSearchDeliveryBranchesQueryKey(branchParams), enabled: !!cityRef, staleTime: 300000, retry: 1 } });
  return (
    <>
      <SearchField id="input-city" label="Місто / населений пункт" value={city}
        placeholder="Почніть вводити назву" options={cityRef ? [] : cities.data ?? []}
        loading={!cityRef && city.length >= 2 && (cityQuery !== city.trim() || cities.isFetching)}
        failed={!cityRef && cities.isError} error={cityError}
        hint={city.length < 2 ? 'Введіть щонайменше 2 літери.' : cityRef ? 'Місто обрано. Нижче виберіть відділення.' : cities.data?.length === 0 ? 'Нічого не знайдено. Перевірте назву населеного пункту.' : 'Оберіть населений пункт зі списку.'}
        onChange={(value) => { setCityRef(''); onChange(value, '', false); }}
        onSelect={(option) => { setCityRef(option.ref); onChange(option.value, '', false); }}
        retry={() => { void cities.refetch(); }} />
      <SearchField id="input-branch" label="Відділення / поштомат Нової пошти" value={branch}
        placeholder="Номер відділення або вулиця" disabled={!cityRef}
        options={branches.data ?? []} loading={!!cityRef && (branchQuery !== branch.trim() || branches.isFetching)}
        failed={branches.isError} error={branchError}
        hint={branches.data?.length === 0 ? 'Не знайдено. Спробуйте інший номер або вулицю.' : 'Пошук за номером або адресою. Оберіть зі списку.'}
        onChange={(value) => onChange(city, value, false)}
        onSelect={(option) => onChange(city, option.value, true)}
        retry={() => { void branches.refetch(); }} />
    </>
  );
}
