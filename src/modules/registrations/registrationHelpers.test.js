import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRegistration, registrationTotals, filteredRegistrations, getRegistrationPaymentStatus } from './registrationHelpers.js';

test('Normalização com pagamento parcial, nome e contato', () => {
  assert.deepEqual(normalizeRegistration({ fullName: '  Ana   Maria  ', contact: '  (68) 99999-1111 ', paymentStatus: 'partial' }), {
    fullName: 'Ana Maria', contact: '(68) 99999-1111', paymentStatus: 'partial', paid: false,
  });
});

test('Os três estados de pagamento são preservados', () => {
  for (const status of ['pending', 'partial', 'paid']) {
    const data = normalizeRegistration({ fullName: 'Ana', contact: 'ana@email.com', paymentStatus: status });
    assert.equal(data.paymentStatus, status);
    assert.equal(data.paid, status === 'paid');
  }
});

test('Cadastro exige nome, contato e um status válido', () => {
  assert.throws(() => normalizeRegistration({ fullName: ' ', contact: '(68) 99999' }));
  assert.throws(() => normalizeRegistration({ fullName: 'Ana', contact: '  ' }));
  assert.throws(() => normalizeRegistration({ fullName: 'Ana', contact: '1234', paymentStatus: 'unknown' }));
  assert.equal(normalizeRegistration({ fullName: 'Ana', contact: 'ana@email.com' }).paymentStatus, 'pending');
});

test('Cadastros antigos usam paid como fallback sem migração', () => {
  assert.equal(getRegistrationPaymentStatus({ paid: true }), 'paid');
  assert.equal(getRegistrationPaymentStatus({ paid: false }), 'pending');
  assert.equal(getRegistrationPaymentStatus({}), 'pending');
  assert.equal(getRegistrationPaymentStatus({ paymentStatus: 'partial', paid: false }), 'partial');
});

test('Totais separam pagos, parciais e pendentes sem perder registros antigos', () => {
  const people = [
    { id: '1', fullName: 'Bianca Lima', contact: '1111', paid: false },
    { id: '2', fullName: 'Ana Luiza', contact: '2222', paid: true },
    { id: '3', fullName: 'Carla Dias', contact: '3333', paymentStatus: 'partial', paid: false },
    { id: '4', fullName: 'Daniel Dias', contact: '4444', paymentStatus: 'pending', paid: false },
  ];
  assert.deepEqual(registrationTotals(people), { total: 4, paid: 1, partial: 1, pending: 2 });
  assert.deepEqual(filteredRegistrations(people, '', 'paid').map(p => p.id), ['2']);
  assert.deepEqual(filteredRegistrations(people, '', 'partial').map(p => p.id), ['3']);
  assert.deepEqual(filteredRegistrations(people, '444', 'pending').map(p => p.id), ['4']);
  assert.deepEqual(filteredRegistrations(people, '', 'all').map(p => p.id), ['2', '1', '3', '4']);
});
