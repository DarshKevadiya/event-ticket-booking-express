import { CATEGORIES, type EventFilters } from '../api/types';
import { formatCategory } from '../lib/format';
import { InputField } from './Field';

interface FilterBarProps {
  filters: EventFilters;
  onChange: (filters: EventFilters) => void;
}

export function FilterBar({ filters, onChange }: FilterBarProps) {
  const bind = (key: keyof EventFilters) => ({
    value: filters[key],
    onChange: (event: { target: { value: string } }) =>
      onChange({ ...filters, [key]: event.target.value }),
  });

  return (
    <search className="block space-y-4">
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">Category</legend>
        {(['', ...CATEGORIES] as const).map((category) => (
          <label
            key={category}
            className="flex min-h-11 cursor-pointer items-center rounded-full px-4 font-medium ring-1 ring-white/40 ring-inset has-checked:bg-marigold has-checked:text-ink has-checked:ring-0 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-marigold"
          >
            <input
              type="radio"
              name="category"
              className="sr-only"
              checked={filters.category === category}
              onChange={() => onChange({ ...filters, category })}
            />
            {category === '' ? 'All' : formatCategory(category)}
          </label>
        ))}
      </fieldset>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <InputField label="Event name" type="search" className="col-span-2" {...bind('name')} />
        <InputField label="Venue" type="search" className="col-span-2" {...bind('venue')} />
        <InputField label="From date" type="date" {...bind('dateFrom')} />
        <InputField label="To date" type="date" {...bind('dateTo')} />
        <InputField label="Lowest price (₹)" type="number" min="0" {...bind('minPrice')} />
        <InputField label="Highest price (₹)" type="number" min="0" {...bind('maxPrice')} />
      </div>
    </search>
  );
}
