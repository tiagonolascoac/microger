import { useEffect, useMemo, useState } from 'react';
import { addDoc, deleteDoc, doc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore';
import { BadgeCheck, CircleDollarSign, ContactRound, Pencil, Plus, Search, Trash2, Users, Wallet, X } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { useAuth } from '../../auth/AuthProvider';
import { registrationsRef } from '../../lib/data';
import { canEditRecords, canManageRecords } from '../../lib/permissions';
import { filteredRegistrations, getRegistrationPaymentStatus, normalizeRegistration, registrationTotals } from './registrationHelpers';

const EMPTY_FORM = { fullName: '', contact: '', paymentStatus: 'pending' };
const PAYMENT_LABELS = { pending: 'Pendente', partial: 'Parcial', paid: 'Pago' };

export default function RegistrationsPage() {
  const { orgId, spaceId, role } = useOutletContext();
  const canEdit = canEditRecords(role);
  const canDelete = canManageRecords(role);
  const { user } = useAuth();
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');

  useEffect(() => {
    setLoading(true); setError('');
    setPeople([]);
    return onSnapshot(registrationsRef(orgId, spaceId), snap => {
      setPeople(snap.docs.map(item => ({ id: item.id, ...item.data() })));
      setLoading(false);
    }, err => { setError(`Não foi possível carregar cadastros: ${err.message}`); setLoading(false); });
  }, [orgId, spaceId]);

  const totals = useMemo(() => registrationTotals(people), [people]);
  const visible = useMemo(() => filteredRegistrations(people, search, status), [people, search, status]);
  const collectionRef = () => registrationsRef(orgId, spaceId);

  function beginEdit(person) {
    if (!canEdit) return;
    setEditingId(person.id);
    setForm({ fullName: person.fullName, contact: person.contact, paymentStatus: getRegistrationPaymentStatus(person) });
    setError(''); setNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canEdit) return; setError(''); setNotice('');
    let values;
    try { values = normalizeRegistration(form); }
    catch (err) { setError(err.message); return; }
    setBusy(true);
    try {
      if (editingId) {
        await updateDoc(doc(collectionRef(), editingId), { ...values, updatedAt: serverTimestamp() });
        setNotice('Cadastro atualizado com sucesso.');
      } else {
        await addDoc(collectionRef(), {
          ...values,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setNotice('Pessoa cadastrada com sucesso.');
      }
      resetForm();
    } catch (err) { setError(`Não foi possível salvar: ${err.message}`); }
    finally { setBusy(false); }
  }

  async function changePaymentStatus(person, paymentStatus) {
    if (!canEdit) return;
    setError(''); setNotice(''); setBusyId(person.id);
    try {
      await updateDoc(doc(collectionRef(), person.id), {
        paymentStatus,
        paid: paymentStatus === 'paid',
        updatedAt: serverTimestamp(),
      });
    } catch (err) { setError(`Não foi possível alterar o pagamento: ${err.message}`); }
    finally { setBusyId(null); }
  }

  async function removePerson(person) {
    if (!canDelete) return;
    if (!window.confirm(`Excluir o cadastro de ${person.fullName}? Essa operação não pode ser desfeita.`)) return;
    setError(''); setNotice(''); setBusyId(person.id);
    try {
      await deleteDoc(doc(collectionRef(), person.id));
      if (editingId === person.id) resetForm();
      setNotice('Cadastro excluído.');
    } catch (err) { setError(`Não foi possível excluir: ${err.message}`); }
    finally { setBusyId(null); }
  }

  return <>
    <div className="page-head">
      <span className="eyebrow">MÓDULO CADASTROS</span>
      <h1>Gerenciamento de pessoas</h1>
      <p className="muted">Nome, contato e situação de pagamento de cada pessoa neste espaço.</p>
    </div>
    <div className="registration-stats">
      <div className="card registration-stat"><Users size={20}/><span>Total cadastrados</span><strong>{totals.total}</strong></div>
      <div className="card registration-stat paid"><BadgeCheck size={20}/><span>Pagos</span><strong>{totals.paid}</strong></div>
      <div className="card registration-stat partial"><Wallet size={20}/><span>Parciais</span><strong>{totals.partial}</strong></div>
      <div className="card registration-stat pending"><CircleDollarSign size={20}/><span>Pendentes</span><strong>{totals.pending}</strong></div>
    </div>
    {error && <div role="alert" className="error-message registration-feedback">{error}</div>}
    {notice && <div role="status" className="success-message registration-feedback">{notice}</div>}
    <div className="registration-layout">
      {canEdit && <section className="card registration-form-card">
        <div className="registration-card-heading"><div className="registration-heading-icon"><ContactRound size={20}/></div><h2>{editingId ? 'Editar cadastro' : 'Nova pessoa'}</h2></div>
        <p className="muted tiny">Preencha as informações para acompanhar os pagamentos.</p>
        <form onSubmit={handleSubmit} className="registration-form">
          <label>Nome completo
            <input name="fullName" required minLength={2} maxLength={120} autoComplete="name" value={form.fullName} placeholder="Ex.: Maria da Silva" onChange={e => setForm(v => ({ ...v, fullName: e.target.value }))}/>
          </label>
          <label>Contato
            <input name="contact" required minLength={3} maxLength={120} value={form.contact} placeholder="Telefone, WhatsApp ou e-mail" onChange={e => setForm(v => ({ ...v, contact: e.target.value }))}/>
          </label>
          <label>Situação do pagamento
            <select name="paymentStatus" value={form.paymentStatus} onChange={e => setForm(v => ({ ...v, paymentStatus: e.target.value }))}>
              <option value="pending">Pendente / Não pago</option>
              <option value="partial">Pagamento parcial</option>
              <option value="paid">Pago</option>
            </select>
          </label>
          <button type="submit" disabled={busy || busyId !== null} className="button primary full"><Plus size={17}/>{busy ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Cadastrar pessoa'}</button>
          {editingId && <button type="button" disabled={busy} className="button outlined full" onClick={resetForm}><X size={16}/> Cancelar edição</button>}
        </form>
      </section>}
      <section className="card registration-list-card">
        <div className="registration-list-head">
          <div><h2>Pessoas cadastradas</h2><p className="muted tiny">{visible.length} de {totals.total} registro(s)</p></div>
          <div className="registration-filters">
            <div className="registration-search"><Search size={17}/><input aria-label="Buscar pessoas" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar nome ou contato..."/></div>
            <select aria-label="Filtrar por pagamento" value={status} onChange={e => setStatus(e.target.value)}><option value="all">Todos</option><option value="paid">Pagos</option><option value="partial">Parciais</option><option value="pending">Pendentes</option></select>
          </div>
        </div>
        {loading ? <div className="registration-empty">Carregando cadastros...</div> : visible.length === 0 ? <div className="registration-empty"><ContactRound size={30}/><strong>{totals.total ? 'Nenhum resultado para os filtros.' : 'Nenhuma pessoa cadastrada.'}</strong><p>Adicione uma pessoa utilizando o formulário ao lado.</p></div> : (
          <div className="registration-table-wrap"><table className="registration-table"><thead><tr><th>Pessoa</th><th>Contato</th><th>Pagamento</th><th className="actions-cell">Ações</th></tr></thead><tbody>
            {visible.map(person => <tr key={person.id}>
              <td><strong>{person.fullName}</strong></td>
              <td className="registration-contact"><ContactRound size={14}/>{person.contact}</td>
              <td>{canEdit ? (
                <select
                  aria-label={`Pagamento de ${person.fullName}`}
                  title="Alterar situação do pagamento"
                  className={`payment-status is-${getRegistrationPaymentStatus(person)}`}
                  value={getRegistrationPaymentStatus(person)}
                  disabled={busyId !== null || busy}
                  onChange={e => changePaymentStatus(person, e.target.value)}
                >
                  <option value="pending">Pendente</option>
                  <option value="partial">Parcial</option>
                  <option value="paid">Pago</option>
                </select>
              ) : (
                <span className={`payment-status is-${getRegistrationPaymentStatus(person)}`}>
                  {PAYMENT_LABELS[getRegistrationPaymentStatus(person)]}
                </span>
              )}</td>
              <td><div className="registration-actions">{canEdit && <button type="button" className="icon-button" disabled={busy || busyId !== null} title="Editar cadastro" aria-label={`Editar ${person.fullName}`} onClick={() => beginEdit(person)}><Pencil size={17}/></button>}{canDelete && <button type="button" className="icon-button delete-btn" disabled={busy || busyId !== null} title="Excluir cadastro" aria-label={`Excluir ${person.fullName}`} onClick={() => removePerson(person)}><Trash2 size={17}/></button>}</div></td>
            </tr>)}
          </tbody></table></div>
        )}
        <p className="muted tiny registration-footnote">Os status Pendente, Parcial e Pago são apenas controles cadastrais; não registram valores nem geram lançamentos no módulo Financeiro.</p>
      </section>
    </div>
  </>;
}
