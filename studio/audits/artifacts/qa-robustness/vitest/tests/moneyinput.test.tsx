// D. MoneyInput: what number reaches the store for each typed or pasted string.
import { it, expect } from 'vitest';
import { useState } from 'react';
import { act } from 'react';
import { MoneyInput } from '../../../../../../src/components/ui/MoneyInput';
import { mount, setInput, say } from './helpers';
it('MoneyInput parsing table', () => {
  let stored = -1;
  function H() { const [v, setV] = useState(0); stored = v; return <MoneyInput label="x" value={v} onChange={setV} />; }
  const { el } = mount(<H />);
  const input = el.querySelector('input')!;
  say('\n## MoneyInput (real component): typed/pasted text -> value sent to onChange -> text shown after blur');
  say(`attributes: type=${input.type} inputMode=${input.inputMode} min=${input.getAttribute('min')} max=${input.getAttribute('max')} maxLength=${input.getAttribute('maxlength')} autocomplete=${input.getAttribute('autocomplete')}`);
  for (const s of ['$1,234.56', '1,2,3', '-50', '(500)', '1e6', '1.5k', '１２３４', ' 2 500 ', '', '.', '1.2.3', '0050', '007', '2500.999', '.5', '0.4', '12abc34', '2,500/mo', '1 000,50', '99999999999999999999', '1'.repeat(400), '3000-3500', '5%']) {
    act(() => { input.focus(); });
    setInput(input, s);
    const sent = stored;
    act(() => { input.blur(); });
    say(`  ${JSON.stringify(s.length > 30 ? s.slice(0, 12) + '…(' + s.length + ' chars)' : s)} -> ${sent} -> "${input.value}"`);
  }
  act(() => { input.focus(); }); setInput(input, '1234.56'); act(() => { input.blur(); });
  const shownBlur = input.value; act(() => { input.focus(); });
  say(`  precision: typed 1234.56, stored ${stored}, shown on blur "${shownBlur}", shown on refocus "${input.value}"`);
  expect(true).toBe(true);
});
