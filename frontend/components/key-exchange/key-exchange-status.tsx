'use client';

import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { Alert, AlertDescription } from '@/components/ui/alert';

export type KeyExchangeStatus = 'idle' | 'initiating' | 'waiting' | 'responding' | 'completing' | 'completed' | 'error';

interface KeyExchangeStatusProps {
  status: KeyExchangeStatus;
  error?: string;
}

export function KeyExchangeStatusComponent({ status, error }: KeyExchangeStatusProps) {
  if (status === 'idle') {
    return null;
  }

  if (status === 'error') {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          {error || 'Key exchange failed. Please try again.'}
        </AlertDescription>
      </Alert>
    );
  }

  const statusConfig = {
    initiating: {
      label: 'Initiating key exchange...',
      variant: 'default' as const,
      showSpinner: true,
    },
    waiting: {
      label: 'Waiting for response...',
      variant: 'secondary' as const,
      showSpinner: true,
    },
    responding: {
      label: 'Responding to key exchange...',
      variant: 'default' as const,
      showSpinner: true,
    },
    completing: {
      label: 'Completing key exchange...',
      variant: 'default' as const,
      showSpinner: true,
    },
    completed: {
      label: 'Key exchange completed',
      variant: 'default' as const,
      showSpinner: false,
    },
  };

  const config = statusConfig[status];

  return (
    <div className="flex items-center gap-2 p-2">
      {config.showSpinner && <Spinner className="h-4 w-4" />}
      <Badge variant={config.variant}>{config.label}</Badge>
    </div>
  );
}

