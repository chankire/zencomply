'use client';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CarerComplianceView } from './CarerComplianceView';
import { HSETierBadge } from './HSETierBadge';
import { Carer } from '@/types';

interface CarerDetailDialogProps {
  carer: Carer;
  open: boolean;
  onClose: () => void;
}

export function CarerDetailDialog({ carer, open, onClose }: CarerDetailDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold">{carer.name}</DialogTitle>
            <HSETierBadge tier={carer.hseTier} percentage={carer.hsePercentage} size="md" />
          </div>
        </DialogHeader>

        <CarerComplianceView carer={carer} />
      </DialogContent>
    </Dialog>
  );
}
