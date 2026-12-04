import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRegistration, registrationTotals, filteredRegistrations } from './registrationHelpers.js';

test('Normalização de cadastro limpa espaços sem afetar contato e pagamento', () => {
  assert.deepEqual(normalizeRegistration({fullName:'  Ana   Maria  ', contact:'  (68) 99999-1111 ', paid:true}), {
    fullName:'Ana Maria', contact:'(68) 99999-1111', paid:true,
  });
});

test('Cadastro exige nome e contato; padrão é pendente', () => {
  assert.throws(() => normalizeRegistration({fullName:' ',contact:'(68) 99999'}));
  assert.throws(() => normalizeRegistration({fullName:'Ana',contact:'  '}));
  assert.equal(normalizeRegistration({fullName:'Ana',contact:'ana@email.com'}).paid, false);
});

test('Contadores e filtros usam status independentemente de busca', () => {
  const people = [
    {id:'1', fullName:'Bianca Lima', contact:'1111', paid:false},
    {id:'2', fullName:'Ana Luiza', contact:'2222', paid:true},
    {id:'3', fullName:'Carla Dias', contact:'3333', paid:true},
  ];
  assert.deepEqual(registrationTotals(people), {total:3,paid:2,pending:1});
  assert.deepEqual(filteredRegistrations(people, '', 'paid').map(p => p.fullName), ['Ana Luiza','Carla Dias']);
  assert.deepEqual(filteredRegistrations(people, '111', 'pending').map(p => p.id), ['1']);
});
