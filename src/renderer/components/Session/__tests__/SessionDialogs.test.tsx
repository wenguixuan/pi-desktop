import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { RenameSessionDialog, DeleteSessionDialog } from '../SessionDialogs'
import { useSessions } from '../../../hooks/useSessions'
import type { SessionInfo } from '../../../stores/session-store'

// Mock useSessions
vi.mock('../../../hooks/useSessions', () => ({
  useSessions: vi.fn(),
}))

const mockRenameSession = vi.fn()
const mockDeleteSession = vi.fn()

const mockSession: SessionInfo = {
  id: 'session-1',
  name: 'My Session',
  path: '/sessions/my-session',
  messageCount: 5,
  createdAt: Date.now() - 86400000,
  updatedAt: Date.now(),
}

const mockSessionEmpty: SessionInfo = {
  id: 'session-2',
  name: '',
  path: '/sessions/empty-session',
  messageCount: 0,
  createdAt: Date.now(),
  updatedAt: Date.now(),
}

beforeEach(() => {
  vi.clearAllMocks()
  ;(useSessions as ReturnType<typeof vi.fn>).mockReturnValue({
    renameSession: mockRenameSession,
    deleteSession: mockDeleteSession,
  })
})

// ── RenameSessionDialog ──

describe('RenameSessionDialog', () => {
  it('renders when session is provided', () => {
    render(<RenameSessionDialog session={mockSession} onClose={vi.fn()} />)

    expect(screen.getByText('Rename Session')).toBeInTheDocument()
    const input = screen.getByDisplayValue('My Session')
    expect(input).toBeInTheDocument()
    expect(screen.getByText('Rename')).toBeInTheDocument()
  })

  it('does not render when session is null', () => {
    render(<RenameSessionDialog session={null} onClose={vi.fn()} />)

    expect(screen.queryByText('Rename Session')).not.toBeInTheDocument()
  })

  it('validates empty name', async () => {
    const onClose = vi.fn()
    render(<RenameSessionDialog session={mockSessionEmpty} onClose={onClose} />)

    const input = screen.getByDisplayValue('')
    fireEvent.change(input, { target: { value: '   ' } })

    const renameButton = screen.getByText('Rename')
    fireEvent.click(renameButton)

    await waitFor(() => {
      expect(screen.getByText('Session name cannot be empty.')).toBeInTheDocument()
    })
    expect(mockRenameSession).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('validates name length', async () => {
    const onClose = vi.fn()
    render(<RenameSessionDialog session={mockSession} onClose={onClose} />)

    const input = screen.getByDisplayValue('My Session')
    fireEvent.change(input, { target: { value: 'a'.repeat(201) } })

    const renameButton = screen.getByText('Rename')
    fireEvent.click(renameButton)

    await waitFor(() => {
      expect(
        screen.getByText('Session name must be 200 characters or fewer.'),
      ).toBeInTheDocument()
    })
    expect(mockRenameSession).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('submits rename on valid name', async () => {
    mockRenameSession.mockResolvedValue(undefined)
    const onClose = vi.fn()

    render(<RenameSessionDialog session={mockSession} onClose={onClose} />)

    const input = screen.getByDisplayValue('My Session')
    fireEvent.change(input, { target: { value: 'Renamed Session' } })

    const renameButton = screen.getByText('Rename')
    fireEvent.click(renameButton)

    await waitFor(() => {
      expect(mockRenameSession).toHaveBeenCalledWith(
        '/sessions/my-session',
        'Renamed Session',
      )
    })
    expect(onClose).toHaveBeenCalled()
  })

  it('submits rename on Enter key', async () => {
    mockRenameSession.mockResolvedValue(undefined)
    const onClose = vi.fn()

    render(<RenameSessionDialog session={mockSession} onClose={onClose} />)

    const input = screen.getByDisplayValue('My Session')
    fireEvent.change(input, { target: { value: 'Enter Rename' } })
    fireEvent.keyDown(input, { key: 'Enter' })

    await waitFor(() => {
      expect(mockRenameSession).toHaveBeenCalledWith(
        '/sessions/my-session',
        'Enter Rename',
      )
    })
    expect(onClose).toHaveBeenCalled()
  })

  it('shows error when rename fails', async () => {
    mockRenameSession.mockRejectedValue(new Error('Network error'))
    const onClose = vi.fn()

    render(<RenameSessionDialog session={mockSession} onClose={onClose} />)

    const input = screen.getByDisplayValue('My Session')
    fireEvent.change(input, { target: { value: 'Failed Rename' } })

    const renameButton = screen.getByText('Rename')
    fireEvent.click(renameButton)

    await waitFor(() => {
      expect(
        screen.getByText('Failed to rename session. Please try again.'),
      ).toBeInTheDocument()
    })
    expect(onClose).not.toHaveBeenCalled()
  })

  it('calls onClose when Cancel is clicked', () => {
    const onClose = vi.fn()
    render(<RenameSessionDialog session={mockSession} onClose={onClose} />)

    const cancelButton = screen.getByText('Cancel')
    fireEvent.click(cancelButton)

    // Radix Dialog calls onOpenChange(false) which calls onClose
    expect(onClose).toHaveBeenCalled()
  })

  it('shows character count', () => {
    render(<RenameSessionDialog session={mockSession} onClose={vi.fn()} />)

    expect(screen.getByText((content) => content.includes('/200 characters'))).toBeInTheDocument()
  })
})

// ── DeleteSessionDialog ──

describe('DeleteSessionDialog', () => {
  it('renders when session is provided', () => {
    render(<DeleteSessionDialog session={mockSession} onClose={vi.fn()} />)

    expect(screen.getByText('Delete Session')).toBeInTheDocument()
    expect(screen.getByText('Irreversible Action')).toBeInTheDocument()
    expect(screen.getByText('Delete')).toBeInTheDocument()
  })

  it('does not render when session is null', () => {
    render(<DeleteSessionDialog session={null} onClose={vi.fn()} />)

    expect(screen.queryByText('Delete Session')).not.toBeInTheDocument()
  })

  it('shows session name in warning', () => {
    render(<DeleteSessionDialog session={mockSession} onClose={vi.fn()} />)

    expect(screen.getByText(/My Session/)).toBeInTheDocument()
  })

  it('calls deleteSession on confirm', async () => {
    mockDeleteSession.mockResolvedValue(undefined)
    const onClose = vi.fn()

    render(<DeleteSessionDialog session={mockSession} onClose={onClose} />)

    const deleteButton = screen.getByText('Delete')
    fireEvent.click(deleteButton)

    await waitFor(() => {
      expect(mockDeleteSession).toHaveBeenCalledWith('/sessions/my-session')
    })
    expect(onClose).toHaveBeenCalled()
  })

  it('shows error when delete fails', async () => {
    mockDeleteSession.mockRejectedValue(new Error('Disk error'))
    const onClose = vi.fn()

    render(<DeleteSessionDialog session={mockSession} onClose={onClose} />)

    const deleteButton = screen.getByText('Delete')
    fireEvent.click(deleteButton)

    await waitFor(() => {
      expect(
        screen.getByText('Failed to delete session. Please try again.'),
      ).toBeInTheDocument()
    })
    expect(onClose).not.toHaveBeenCalled()
  })

  it('calls onClose when Cancel is clicked', () => {
    const onClose = vi.fn()
    render(<DeleteSessionDialog session={mockSession} onClose={onClose} />)

    const cancelButton = screen.getByText('Cancel')
    fireEvent.click(cancelButton)

    expect(onClose).toHaveBeenCalled()
  })
})
