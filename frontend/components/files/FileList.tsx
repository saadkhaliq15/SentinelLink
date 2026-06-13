import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getConversationFiles, downloadAndDecryptFile } from '@/lib/services/file.service';
import { toast } from 'sonner';

interface FileListProps {
  conversationId: string;
  token: string;
  getSessionKey: () => Promise<CryptoKey | null>;
}

interface DisplayFile {
  id: string;
  filename: string;
  mimeType: string;
  fileSize: number;
  timestamp: string;
}

export function FileList({ conversationId, token, getSessionKey }: FileListProps) {
  const [files, setFiles] = useState<DisplayFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const loadFiles = async () => {
    setIsLoading(true);
    try {
      const response = await getConversationFiles(token, conversationId, {
        page: 1,
        limit: 50,
        sort: 'createdAt',
        order: 'desc',
      });
      setFiles(
        response.files.map((f) => ({
          id: f.id,
          filename: f.filename,
          mimeType: f.mimeType,
          fileSize: f.fileSize,
          timestamp: f.timestamp,
        }))
      );
    } catch (error) {
      console.error('Error loading files:', error);
      toast.error('Failed to load shared files');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadFiles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId, token]);

  const handleDownload = async (fileId: string, filename: string) => {
    setDownloadingId(fileId);
    try {
      const sessionKey = await getSessionKey();
      if (!sessionKey) {
        toast.error('No session key available for this conversation');
        return;
      }

      const blob = await downloadAndDecryptFile(token, fileId, sessionKey);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading file:', error);
      toast.error(
        error instanceof Error ? error.message : 'Failed to download file'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <Card>
      <CardContent className="space-y-3 pt-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Shared Files</h3>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => void loadFiles()}
            disabled={isLoading}
          >
            Refresh
          </Button>
        </div>
        {isLoading ? (
          <p className="text-xs text-muted-foreground">Loading files…</p>
        ) : files.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No files shared in this conversation yet.
          </p>
        ) : (
          <ul className="space-y-2 max-h-64 overflow-y-auto text-sm">
            {files.map((file) => (
              <li
                key={file.id}
                className="flex items-center justify-between gap-2 rounded-md border px-2 py-1.5"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">{file.filename}</div>
                  <div className="text-xs text-muted-foreground">
                    {file.mimeType} · {Math.round(file.fileSize / 1024)} KB
                  </div>
                </div>
                <Button
                  size="xs"
                  onClick={() => void handleDownload(file.id, file.filename)}
                  disabled={downloadingId === file.id}
                >
                  {downloadingId === file.id ? 'Downloading…' : 'Download'}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}


