import { FileUpload } from './FileUpload';
import { FileList } from './FileList';

interface FileSharingViewProps {
  conversationId: string;
  token: string;
  getSessionKey: () => Promise<CryptoKey | null>;
}

export function FileSharingView({
  conversationId,
  token,
  getSessionKey,
}: FileSharingViewProps) {
  return (
    <div className="space-y-4">
      <FileUpload
        recipientId={conversationId}
        token={token}
        getSessionKey={getSessionKey}
        onUploaded={async () => {
          // no-op; FileList has its own refresh, but this prop allows future wiring
        }}
      />
      <FileList
        conversationId={conversationId}
        token={token}
        getSessionKey={getSessionKey}
      />
    </div>
  );
}


