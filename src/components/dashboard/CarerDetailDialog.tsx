'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CarerComplianceView } from './CarerComplianceView';
import { HSETierBadge } from './HSETierBadge';
import { Carer } from '@/types';
import { Trash2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface CarerDetailDialogProps {
  carer: Carer;
  open: boolean;
  onClose: () => void;
  onDelete?: (carerId: string) => Promise<void>;
}

export function CarerDetailDialog({ carer, open, onClose, onDelete }: CarerDetailDialogProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!onDelete) return;
    setIsDeleting(true);
    await onDelete(carer.id);
    setIsDeleting(false);
    setConfirmDelete(false);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) { setConfirmDelete(false); onClose(); } }}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold">{carer.name}</DialogTitle>
            <div className="flex items-center gap-3">
              <HSETierBadge tier={carer.hseTier} percentage={carer.hsePercentage} size="md" />
              {onDelete && !confirmDelete && (
                <button
                  onClick={() => setConfirmDelete(true)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                  title="Delete carer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </DialogHeader>

        {/* Delete confirmation banner */}
        {confirmDelete && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 mb-2">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-red-800">Delete {carer.name}?</p>
                <p className="text-xs text-red-700 mt-0.5">
                  This will permanently remove {carer.documents.length} document{carer.documents.length !== 1 ? 's' : ''} and all compliance data for this carer. This cannot be undone.
                </p>
                <div className="flex items-center gap-2 mt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setConfirmDelete(false)}
                    disabled={isDeleting}
                    className="text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="text-xs bg-red-600 hover:bg-red-700 text-white border-0"
                  >
                    {isDeleting ? 'Deleting…' : 'Yes, delete carer'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        <CarerComplianceView carer={carer} />
      </DialogContent>
    </Dialog>
  );
}
