import { Button } from '@mui/material';
import { HTC_COLLAPSE } from './constants/htc-collapse.constants';

export function HtcCollapseToggle({
  open,
  onToggle,
}: {
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <Button size="small" onClick={onToggle} sx={{ alignSelf: 'flex-start', minWidth: 0, px: 0.5 }}>
      {open ? HTC_COLLAPSE.less : HTC_COLLAPSE.more}
    </Button>
  );
}
