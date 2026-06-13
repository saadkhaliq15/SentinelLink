'use client';

import { useAuth } from '@/contexts/auth-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { generateRSAKeyPair, exportPublicKeyPEM, exportPrivateKeyJWK, isWebCryptoAvailable } from '@/lib/services/crypto.service';
import { storePrivateKey, isIndexedDBAvailable } from '@/lib/services/key-storage.service';

export default function RegisterPage() {
  const router = useRouter();
  const { register, isAuthenticated } = useAuth();
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingKeys, setIsGeneratingKeys] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      router.push('/');
    }
  }, [isAuthenticated, router]);

  // Don't render if already authenticated (will redirect)
  if (isAuthenticated) {
    return null;
  }

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Username validation
    if (!formData.username) {
      newErrors.username = 'Username is required';
    } else if (formData.username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters long';
    } else if (!/^[a-zA-Z0-9_]+$/.test(formData.username)) {
      newErrors.username = 'Username can only contain letters, numbers, and underscores';
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters long';
    }

    // Confirm password validation
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validateForm()) {
      return;
    }

    // Check if Web Crypto API is available
    if (!isWebCryptoAvailable()) {
      setSubmitError('Web Crypto API is not available in this browser. Please use a modern browser.');
      return;
    }

    // Check if IndexedDB is available
    if (!isIndexedDBAvailable()) {
      setSubmitError('IndexedDB is not available in this browser. Private keys cannot be stored securely.');
      return;
    }

    setIsSubmitting(true);
    setIsGeneratingKeys(true);

    try {
      // Step 1: Generate RSA-2048 key pair
      const keyPair = await generateRSAKeyPair();
      
      // Step 2: Export public key as PEM format
      const publicKeyPEM = await exportPublicKeyPEM(keyPair.publicKey);
      
      // Step 3: Export private key as JWK for storage
      const privateKeyJWK = await exportPrivateKeyJWK(keyPair.privateKey);
      
      setIsGeneratingKeys(false);

      // Step 4: Register user with public key
      const authResponse = await register({
        username: formData.username,
        password: formData.password,
        publicKey: publicKeyPEM,
      });

      // Step 5: Store private key in IndexedDB (after successful registration)
      await storePrivateKey(authResponse.userId, privateKeyJWK);

      // Step 6: Redirect to home page
      router.push('/');
    } catch (error) {
      setIsGeneratingKeys(false);
      if (error instanceof Error) {
        if (error.message.includes('Web Crypto') || error.message.includes('IndexedDB')) {
          setSubmitError(error.message);
        } else if (error.message.includes('key')) {
          setSubmitError('Failed to generate encryption keys. Please try again.');
        } else {
          setSubmitError(error.message);
        }
      } else {
        setSubmitError('Registration failed. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black px-4">
      <div className="w-full max-w-md space-y-8 rounded-lg bg-white dark:bg-zinc-900 p-8 shadow-lg">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-black dark:text-zinc-50">Create an Account</h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Register to access the secure messaging system
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              type="text"
              value={formData.username}
              onChange={(e) => {
                setFormData({ ...formData, username: e.target.value });
                setErrors({ ...errors, username: '' });
              }}
              placeholder="Enter your username"
              aria-invalid={!!errors.username}
              disabled={isSubmitting}
            />
            {errors.username && (
              <p className="text-sm text-red-600 dark:text-red-400">{errors.username}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={formData.password}
              onChange={(e) => {
                setFormData({ ...formData, password: e.target.value });
                setErrors({ ...errors, password: '' });
              }}
              placeholder="Enter your password (min. 8 characters)"
              aria-invalid={!!errors.password}
              disabled={isSubmitting}
            />
            {errors.password && (
              <p className="text-sm text-red-600 dark:text-red-400">{errors.password}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm Password</Label>
            <Input
              id="confirmPassword"
              type="password"
              value={formData.confirmPassword}
              onChange={(e) => {
                setFormData({ ...formData, confirmPassword: e.target.value });
                setErrors({ ...errors, confirmPassword: '' });
              }}
              placeholder="Confirm your password"
              aria-invalid={!!errors.confirmPassword}
              disabled={isSubmitting}
            />
            {errors.confirmPassword && (
              <p className="text-sm text-red-600 dark:text-red-400">{errors.confirmPassword}</p>
            )}
          </div>

          {submitError && (
            <div className="rounded-md bg-red-50 dark:bg-red-900/20 p-3">
              <p className="text-sm text-red-800 dark:text-red-200">{submitError}</p>
            </div>
          )}

          {isGeneratingKeys && (
            <div className="rounded-md bg-blue-50 dark:bg-blue-900/20 p-3">
              <p className="text-sm text-blue-800 dark:text-blue-200">
                Generating encryption keys... This may take a few seconds.
              </p>
            </div>
          )}

          <Button type="submit" className="w-full" disabled={isSubmitting || isGeneratingKeys}>
            {isGeneratingKeys
              ? 'Generating Keys...'
              : isSubmitting
              ? 'Creating Account...'
              : 'Register'}
          </Button>
        </form>

        <div className="text-center text-sm">
          <span className="text-zinc-600 dark:text-zinc-400">Already have an account? </span>
          <Link
            href="/login"
            className="font-medium text-primary hover:underline"
          >
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}

