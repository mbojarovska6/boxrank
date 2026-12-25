import { useEffect, useState, FormEvent } from 'react';
import { weightClasses, WeightClass } from '../api';

const EMPTY_FORM = { name: '', minWeight: '', maxWeight: '' };
const EDIT_FORM_ID = 'edit-weight-class';

type ClassForm = typeof EMPTY_FORM;

const toPayload = (form: ClassForm) => ({
  name: form.name.trim(),
  minWeight: parseFloat(form.minWeight),
  maxWeight: parseFloat(form.maxWeight),
});

const formatWeight = (weight: number) => weight.toLocaleString('sl-SI');

export default function WeightClasses() {
  const [classes, setClasses] = useState<WeightClass[] | null>(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [newClass, setNewClass] = useState(EMPTY_FORM);
  const [editId, setEditId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [toDelete, setToDelete] = useState<WeightClass | null>(null);

  const load = () => weightClasses.getAll()
    .then(r => setClasses(r.data))
    .catch(() => setError('Kategorij ni bilo mogoče naložiti.'));
  useEffect(() => { load(); }, []);

  const clearMessages = () => {
    setMsg('');
    setError('');
  };

  // Runs one change, shows its result and returns whether it succeeded.
  const save = async (change: () => Promise<unknown>, successMsg: string) => {
    clearMessages();
    setSaving(true);
    try {
      await change();
    } catch (e) {
      const err = e as { response?: { data?: { message?: string } } };
      setError(err.response?.data?.message ?? 'Napaka.');
      return false;
    } finally {
      setSaving(false);
    }
    setMsg(successMsg);
    load();
    return true;
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (await save(() => weightClasses.create(toPayload(newClass)), 'Kategorija dodana!')) {
      setNewClass(EMPTY_FORM);
    }
  };

  const startEdit = (c: WeightClass) => {
    clearMessages();
    setEditId(c.id);
    setEditForm({ name: c.name, minWeight: String(c.minWeight), maxWeight: String(c.maxWeight) });
  };

  const cancelEdit = () => {
    clearMessages();
    setEditId(null);
  };

  const handleUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (editId === null) return;
    if (await save(() => weightClasses.update(editId, toPayload(editForm)), 'Kategorija shranjena!')) {
      setEditId(null);
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    const { id } = toDelete;
    setToDelete(null);
    await save(() => weightClasses.remove(id), 'Kategorija izbrisana.');
  };

  return (
    <div className="page">
      <h1>Kategorije teže</h1>

      <h3>Dodaj kategorijo</h3>
      <form onSubmit={handleAdd} className="form form-inline">
        <label>Ime
          <input value={newClass.name} onChange={e => setNewClass({ ...newClass, name: e.target.value })} required />
        </label>
        <label>Min. teža (kg)
          <input type="number" step="any" value={newClass.minWeight} onChange={e => setNewClass({ ...newClass, minWeight: e.target.value })} required />
        </label>
        <label>Maks. teža (kg)
          <input type="number" step="any" value={newClass.maxWeight} onChange={e => setNewClass({ ...newClass, maxWeight: e.target.value })} required />
        </label>
        <button type="submit" className="btn btn-primary" disabled={saving}>Dodaj</button>
      </form>

      <h3>Seznam kategorij</h3>
      {msg && <p className="success">{msg}</p>}
      {error && <p className="error">{error}</p>}

      {classes === null
        ? !error && <p className="loading">Nalagam …</p>
        : classes.length === 0
          ? <p className="empty">Ni kategorij teže.</p>
          : <table className="table">
              <thead>
                <tr><th>Ime</th><th>Min. teža (kg)</th><th>Maks. teža (kg)</th><th>Akcija</th></tr>
              </thead>
              <tbody>
                {classes.map(c => c.id === editId
                  ? (
                    // A form cannot wrap a table row, so the inputs are linked to it by id.
                    <tr key={c.id}>
                      <td><input form={EDIT_FORM_ID} aria-label="Uredi ime" value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} required /></td>
                      <td><input form={EDIT_FORM_ID} aria-label="Uredi min. težo" type="number" step="any" value={editForm.minWeight} onChange={e => setEditForm({ ...editForm, minWeight: e.target.value })} required /></td>
                      <td><input form={EDIT_FORM_ID} aria-label="Uredi maks. težo" type="number" step="any" value={editForm.maxWeight} onChange={e => setEditForm({ ...editForm, maxWeight: e.target.value })} required /></td>
                      <td>
                        <form id={EDIT_FORM_ID} onSubmit={handleUpdate} className="action-cell">
                          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>Shrani</button>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={cancelEdit}>Prekliči</button>
                        </form>
                      </td>
                    </tr>
                  )
                  : (
                    <tr key={c.id}>
                      <td>{c.name}</td>
                      <td>{formatWeight(c.minWeight)}</td>
                      <td>{formatWeight(c.maxWeight)}</td>
                      <td className="action-cell">
                        <button className="btn btn-secondary btn-sm" onClick={() => startEdit(c)}>Uredi</button>
                        <button className="btn btn-danger btn-sm" onClick={() => setToDelete(c)}>Izbriši</button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
      }

      {toDelete && (
        <div className="modal-overlay">
          <div className="modal" role="dialog" aria-label="Potrditev brisanja">
            <h3>Izbrišem kategorijo »{toDelete.name}«?</h3>
            <div className="modal-actions">
              <button className="btn btn-danger" onClick={handleDelete}>Izbriši</button>
              <button className="btn btn-secondary" onClick={() => setToDelete(null)}>Prekliči</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
