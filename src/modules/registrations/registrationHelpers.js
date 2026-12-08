/**
 * A partir da v0.5, paymentStatus é a fonte de verdade.
 * O campo `paid` continua como espelho para compatibilidade com os cadastros v0.3/v0.4.
 */
export const PAYMENT_STATUSES = Object.freeze(['pending', 'partial', 'paid']);

export function getRegistrationPaymentStatus(registration) {
  if (PAYMENT_STATUSES.includes(registration?.paymentStatus)) {
    return registration.paymentStatus;
  }
  return registration?.paid === true ? 'paid' : 'pending';
}

export function normalizeRegistration({ fullName, contact, paymentStatus, paid }) {
  const name = String(fullName || '').trim().replace(/\s+/g, ' ');
  const normalizedContact = String(contact || '').trim();
  if (name.length < 2 || name.length > 120) {
    throw new Error('Informe o nome completo (2 a 120 caracteres).');
  }
  if (normalizedContact.length < 3 || normalizedContact.length > 120) {
    throw new Error('Informe um contato válido (3 a 120 caracteres).');
  }
  // Compatibilidade: formulários de versões anteriores só enviavam o booleano `paid`.
  const resolvedStatus = paymentStatus === undefined
    ? (paid === true ? 'paid' : 'pending')
    : paymentStatus;
  if (!PAYMENT_STATUSES.includes(resolvedStatus)) {
    throw new Error('Selecione uma situação de pagamento válida.');
  }
  return {
    fullName: name,
    contact: normalizedContact,
    paymentStatus: resolvedStatus,
    paid: resolvedStatus === 'paid',
  };
}

export function registrationTotals(registrations) {
  const result = { total: registrations.length, paid: 0, partial: 0, pending: 0 };
  for (const item of registrations) result[getRegistrationPaymentStatus(item)] += 1;
  return result;
}

export function filteredRegistrations(registrations, term = '', status = 'all') {
  const needle = String(term || '').trim().toLocaleLowerCase('pt-BR');
  return registrations.filter(item =>
    (status === 'all' || getRegistrationPaymentStatus(item) === status) &&
    (!needle || `${item.fullName} ${item.contact}`.toLocaleLowerCase('pt-BR').includes(needle))
  ).sort((a, b) => a.fullName.localeCompare(b.fullName, 'pt-BR'));
}
