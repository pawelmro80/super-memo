import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import DeleteConfirmModal from './DeleteConfirmModal';

describe('DeleteConfirmModal', () => {
    it('should not render if not open', () => {
        const onClose = vi.fn();
        const onConfirm = vi.fn();
        render(<DeleteConfirmModal isOpen={false} onClose={onClose} onConfirm={onConfirm} title="Delete" message="Sure?" />);
        expect(screen.queryByText('Delete')).toBeNull();
    });

    it('should render correct title and message', () => {
        const onClose = vi.fn();
        const onConfirm = vi.fn();
        render(<DeleteConfirmModal isOpen={true} onClose={onClose} onConfirm={onConfirm} title="Delete Item" message="Are you absolutely sure?" />);

        expect(screen.getByText('Delete Item')).toBeDefined();
        expect(screen.getByText('Are you absolutely sure?')).toBeDefined();
    });

    it('should call onClose when clicking Cancel', () => {
        const onClose = vi.fn();
        const onConfirm = vi.fn();
        render(<DeleteConfirmModal isOpen={true} onClose={onClose} onConfirm={onConfirm} title="Delete" message="Sure?" />);

        fireEvent.click(screen.getByText('Cancel'));
        expect(onClose).toHaveBeenCalled();
        expect(onConfirm).not.toHaveBeenCalled();
    });

    it('should call onConfirm and onClose when clicking Delete', () => {
        const onClose = vi.fn();
        const onConfirm = vi.fn();
        render(<DeleteConfirmModal isOpen={true} onClose={onClose} onConfirm={onConfirm} title="Delete" message="Sure?" />);

        fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
        expect(onConfirm).toHaveBeenCalled();
        expect(onClose).toHaveBeenCalled();
    });
});
