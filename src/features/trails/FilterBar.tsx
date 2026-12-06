import type { FilterOption, SortOrder, StatusFilter } from '@/lib/sites';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SORT_OPTIONS, STATUS_OPTIONS } from '@/lib/sites';
import styles from './filterStyles';

type FilterBarProps = {
  status: StatusFilter;
  sort: SortOrder;
  onStatusChange: (value: StatusFilter) => void;
  onSortChange: (value: SortOrder) => void;
};

function Chip({
  label,
  open,
  onPress,
}: {
  label: string;
  open: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.chip, open && styles.chipOpen]}
    >
      <Text style={[styles.chipText, open && styles.chipTextOpen]}>
        {label} ⌄
      </Text>
    </Pressable>
  );
}

function Menu<T extends string>({
  options,
  selected,
  onSelect,
}: {
  options: FilterOption<T>[];
  selected: T;
  onSelect: (value: T) => void;
}) {
  return (
    <View style={styles.menu}>
      {options.map(option => (
        <Pressable
          key={option.value}
          accessibilityRole="button"
          onPress={() => onSelect(option.value)}
          style={styles.menuOption}
        >
          <Text style={styles.menuText}>{option.label}</Text>
          {option.value === selected && <Text style={styles.check}>✓</Text>}
        </Pressable>
      ))}
    </View>
  );
}

export default function FilterBar({
  status,
  sort,
  onStatusChange,
  onSortChange,
}: FilterBarProps) {
  const [open, setOpen] = useState<'status' | 'sort' | null>(null);
  const statusLabel =
    STATUS_OPTIONS.find(option => option.value === status)?.label ?? '';
  const sortLabel =
    SORT_OPTIONS.find(option => option.value === sort)?.label ?? '';

  function toggle(menu: 'status' | 'sort') {
    setOpen(current => (current === menu ? null : menu));
  }

  return (
    <View style={styles.filterWrap}>
      <View style={styles.filterRow}>
        <Chip
          label={statusLabel}
          open={open === 'status'}
          onPress={() => toggle('status')}
        />
        <Chip
          label={sortLabel}
          open={open === 'sort'}
          onPress={() => toggle('sort')}
        />
      </View>
      {open === 'status' && (
        <Menu
          options={STATUS_OPTIONS}
          selected={status}
          onSelect={value => {
            onStatusChange(value);
            setOpen(null);
          }}
        />
      )}
      {open === 'sort' && (
        <Menu
          options={SORT_OPTIONS}
          selected={sort}
          onSelect={value => {
            onSortChange(value);
            setOpen(null);
          }}
        />
      )}
    </View>
  );
}
