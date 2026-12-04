export function normalizeRegistration({ fullName, contact, paid }) {
  const name = String(fullName || '').trim().replace(/\s+/g, ' ');
  const normalizedContact = String(contact || '').trim();
  if (name.length < 2 || name.length > 120) {
    throw new Error('Informe o nome completo (2 a 120 caracteres).');
  }
  if (normalizedContact.length < 3 || normalizedContact.length > 120) {
    throw new Error('Informe um contato válido (3 a 120 caracteres).');
  }
  return { fullName: name, contact: normalizedContact, paid: paid === true };
}

export function registrationTotals(registrations) {
  const paid = registrations.filter(item => item.paid === true).length;
  return { total: registrations.length, paid, pending: registrations.length - paid };
}

export function filteredRegistrations(registrations, term = '', status = 'all') {
  const needle = term.trim().toLocaleLowerCase('pt-BR');
  return registrations.filter(item =>
    (status === 'all' || (status === 'paid' ? item.paid === true : !item.paid)) &&
    (!needle || `${item.fullName} ${item.contact}`.toLocaleLowerCase('pt-BR').includes(needle))
  ).sort((a, b) => a.fullName.localeCompare(b.fullName, 'pt-BR'));
}
