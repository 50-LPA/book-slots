import { render, screen } from '@testing-library/react'
import ProfileForm from './ProfileForm.jsx'

jest.mock('./toast.jsx', () => ({ toast: jest.fn(), confirmAsk: jest.fn() }))

test('opens at the section asked for, with the cursor in its first empty box', () => {
  const shown = []
  Element.prototype.scrollIntoView = function () { shown.push(this.dataset.at) }
  Element.prototype.getClientRects = () => [{}] // jsdom has no layout
  const record = { id: 'c1', name: 'A B', phone: '9000000000', reference: '', companies: [], tech: [] }
  for (const at of ['details', 'tech', 'career', 'experience', 'signature']) {
    render(<ProfileForm record={record} showAt={at} onSave={jest.fn()} onBack={jest.fn()} />).unmount()
  }
  expect(shown).toEqual(['details', 'tech', 'career', 'experience', 'signature'])
  render(<ProfileForm record={record} showAt="details" onSave={jest.fn()} onBack={jest.fn()} />)
  expect(screen.getByLabelText(/REFERENCE NAME/)).toHaveFocus()
})
