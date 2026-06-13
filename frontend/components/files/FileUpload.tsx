import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { uploadEncryptedFile } from '@/lib/services/file.service';
import { toast } from 'sonner';

interface FileUploadProps {
  recipientId: string;
  token: string;
  getSessionKey: () => Promise<CryptoKey | null>;
  onUploaded?: () => void;
}

export function FileUpload({ recipientId, token, getSessionKey, onUploaded }: FileUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    setFile(selected);
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error('Please select a file to upload');
      return;
    }

    setIsUploading(true);
    try {
      const sessionKey = await getSessionKey();
      if (!sessionKey) {
        toast.error('No session key available for this conversation');
        return;
      }

      await uploadEncryptedFile(file, recipientId, sessionKey, token);
      toast.success('File uploaded securely');
      setFile(null);
      if (onUploaded) {
        void onUploaded();
      }
    } catch (error) {
      console.error('Error uploading file:', error);
      toast.error(
        error instanceof Error ? error.message : 'Failed to upload file'
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <Input
          type="file"
          onChange={handleFileChange}
          className="flex-1"
        />
        <Button
          onClick={handleUpload}
          disabled={isUploading || !file}
          size="sm"
        >
          {isUploading ? 'Uploading…' : 'Encrypt & Upload'}
        </Button>
      </div>
      {file && (
        <p className="text-xs text-muted-foreground">
          Selected: {file.name} ({Math.round(file.size / 1024)} KB)
        </p>
      )}
    </div>
  );
}


