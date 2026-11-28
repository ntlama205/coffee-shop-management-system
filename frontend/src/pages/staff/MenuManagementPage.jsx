// Staff add, edit, delete and switch availability of menu items.

import { useMemo, useState } from 'react';
import { useFetch } from '../../hooks/useFetch.js';
import { menuService } from '../../services/menuService.js';
import { useToast } from '../../context/ToastContext.jsx';
import MenuTable from '../../components/staff/MenuTable.jsx';
import MenuForm from '../../components/staff/MenuForm.jsx';
import Modal from '../../components/common/Modal.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/StateViews.jsx';
import { pluralise } from '../../utils/format.js';

export default function MenuManagementPage() {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [availability, setAvailability] = useState('');
  const [editing, setEditing] = useState(null);   // null = closed, {} = new item, item = editing
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const [busyId, setBusyId] = useState(null);

  const { data, setData, loading, error, reload } = useFetch(async (signal) => {
    const [items, categories] = await Promise.all([menuService.getAll(signal), menuService.getCategories(signal)]);
    return { items, categories };
  }, []);

  const visible = useMemo(() => {
    if (!data) return [];
    const term = search.trim().toLowerCase();
    return data.items.filter((item) =>
      (!term || item.name.toLowerCase().includes(term) || item.description.toLowerCase().includes(term)) &&
      (!category || item.category === category) &&
      (!availability || String(item.available) === availability)
    );
  }, [data, search, category, availability]);

  const replaceItem = (updated) => setData((current) => ({ ...current, items: current.items.map((i) => (i.id === updated.id ? updated : i)) }));

  const openForm = (item) => {
    setServerErrors({});
    setEditing(item);
  };

  const save = async (values) => {
    setSaving(true);
    setServerErrors({});
    try {
      if (editing.id) {
        replaceItem(await menuService.update(editing.id, values));
        showToast('Menu item updated successfully');
      } else {
        await menuService.create(values);
        showToast('Menu item added successfully');
        reload({ quiet: true });
      }
      setEditing(null);
    } catch (err) {
      setServerErrors(err.fieldErrors ? err.fieldErrors() : {});
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (item) => {
    setBusyId(item.id);
    try {
      const { id, createdAt, updatedAt, ...fields } = item;
      const updated = await menuService.update(id, { ...fields, available: !item.available });
      replaceItem(updated);
      showToast(`${updated.name} is now ${updated.available ? 'available' : 'unavailable'}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    setSaving(true);
    try {
      await menuService.remove(deleting.id);
      setData((current) => ({ ...current, items: current.items.filter((i) => i.id !== deleting.id) }));
      showToast(`${deleting.name} deleted`);
      setDeleting(null);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) return <LoadingState message="Loading menu..." />;
  if (error && !data) return <ErrorState title="Unable to load the menu" error={error} onRetry={reload} />;

  const availableCount = data.items.filter((i) => i.available).length;

  return (
    <div className="staff-page">
      <header className="staff-page__header">
        <div>
          <h1 className="staff-page__title">Menu items</h1>
          <p className="muted">{pluralise(data.items.length, 'item')} · {availableCount} available</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={() => openForm({})}>+ Add menu item</button>
      </header>

      <div className="toolbar toolbar--spread">
        <div className="search-field search-field--compact">
          <label htmlFor="menu-admin-search" className="visually-hidden">Search menu items</label>
          <input id="menu-admin-search" type="search" className="input input--sm" placeholder="Search menu items" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="toolbar">
          <label htmlFor="menu-admin-category" className="visually-hidden">Category</label>
          <select id="menu-admin-category" className="input input--sm" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {data.categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <label htmlFor="menu-admin-availability" className="visually-hidden">Availability</label>
          <select id="menu-admin-availability" className="input input--sm" value={availability} onChange={(e) => setAvailability(e.target.value)}>
            <option value="">Any availability</option>
            <option value="true">Available</option>
            <option value="false">Unavailable</option>
          </select>
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState icon="📋" title="No menu items found" action={data.items.length === 0 ? <button type="button" className="btn btn--primary" onClick={() => openForm({})}>Add the first item</button> : null}>
          {data.items.length === 0 ? 'Add your first menu item to start taking orders.' : 'No items match these filters.'}
        </EmptyState>
      ) : (
        <MenuTable items={visible} onEdit={openForm} onDelete={setDeleting} onToggle={toggle} busyId={busyId} />
      )}

      <Modal
        open={Boolean(editing)}
        title={editing?.id ? `Edit ${editing.name}` : 'Add menu item'}
        onClose={() => !saving && setEditing(null)}
        footer={(
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setEditing(null)} disabled={saving}>Cancel</button>
            <button type="submit" form="menu-form" className="btn btn--primary" disabled={saving}>{saving ? 'Saving...' : editing?.id ? 'Save changes' : 'Add item'}</button>
          </>
        )}
      >
        {editing && (
          <MenuForm key={editing.id || 'new'} initial={editing.id ? editing : null} categories={data.categories} onSubmit={save} serverErrors={serverErrors} />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete menu item?"
        message={deleting ? `"${deleting.name}" will be removed from the menu. Past orders keep their own copy of the item, so they are not affected.` : ''}
        confirmLabel="Delete item"
        danger
        busy={saving}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
