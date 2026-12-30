import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import ProfileForm from './ProfileForm.jsx'
import { confirmAsk, toast } from './toast.jsx'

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

jest.mock('./SignaturePad.jsx', () => ({ __esModule: true, default: ({ onSave }) => <button onClick={() => onSave('data:image/png;base64,AA')}>pad save</button> }))

test('a candidate signs their read-only profile once; a failed save keeps the pad open', async () => {
  confirmAsk.mockResolvedValue(true)
  const onSign = jest.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue()
  const record = { id: 'c1', name: 'A B', phone: '9000000000', companies: [], tech: ['Python'], reference: 'R', parentsNo: '9000000001', parentsRel: 'Father', spouseNo: '9000000002', spouseRel: 'Sister', passOut: '2020-05', expYears: '0' }
  const incomplete = render(<ProfileForm record={{ ...record, reference: '' }} readOnly mine onSign={onSign} onBack={jest.fn()} />)
  fireEvent.click(screen.getByRole('button', { name: 'Sign here' }))
  expect(toast).toHaveBeenCalledWith(expect.stringContaining('Still to fill: Reference.'), expect.anything())
  expect(screen.queryByText('pad save')).toBeNull()
  incomplete.unmount()
  render(<ProfileForm record={record} readOnly mine onSign={onSign} onBack={jest.fn()} />)
  fireEvent.click(screen.getByRole('button', { name: 'Sign here' }))
  fireEvent.click(await screen.findByText('pad save'))
  await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.stringContaining('offline'), { tone: 'error' }))
  expect(screen.queryByAltText('Candidate signature')).toBeNull()
  fireEvent.click(screen.getByText('pad save'))
  await screen.findByAltText('Candidate signature')
  expect(onSign.mock.calls[1][0]).toMatchObject({ signature: 'data:image/png;base64,AA' })
  expect(screen.queryByText('pad save')).toBeNull()
  expect(screen.queryByRole('button', { name: /sign/i })).toBeNull()
})

describe('admin saves a signed profile', () => {
  const record = { id: 'c1', name: 'A B', phone: '9000000000', reference: 'R', companies: [], tech: [], passOuts: [{ type: 'hsc', date: '2020-05' }], signature: 'data:old', signedAt: '2026-12-01', signDate: '01-DEC-2026' }
  const open = () => {
    const onSave = jest.fn().mockResolvedValue(true)
    render(<ProfileForm record={record} onSave={onSave} onBack={jest.fn()} />)
    return onSave
  }
  const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  beforeEach(() => confirmAsk.mockReset())

  test('a changed detail removes the signature, after asking', async () => {
    const onSave = open()
    fireEvent.change(screen.getByLabelText(/REFERENCE NAME/), { target: { value: 'New' } })
    confirmAsk.mockResolvedValueOnce(false)
    save()
    await waitFor(() => expect(confirmAsk).toHaveBeenCalledTimes(1))
    expect(onSave).not.toHaveBeenCalled()
    confirmAsk.mockResolvedValueOnce(true)
    save()
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ reference: 'New', signature: '', signedAt: '' })))
    await waitFor(() => expect(screen.queryByAltText('Candidate signature')).toBeNull())
  })

  test('advance and phase keep it, and never write the signature', async () => {
    const onSave = open()
    fireEvent.change(screen.getByLabelText('Advance amount paid'), { target: { value: '5000' } })
    save()
    await waitFor(() => expect(onSave).toHaveBeenCalled())
    expect(confirmAsk).not.toHaveBeenCalled()
    expect(onSave.mock.calls[0][0]).toMatchObject({ advanceAmount: '5000' })
    expect(onSave.mock.calls[0][0]).not.toHaveProperty('signature')
    expect(screen.getByAltText('Candidate signature')).toBeInTheDocument()
  })
})
