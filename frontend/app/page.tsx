'use client';

import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function Home() {
  const { isAuthenticated, user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-50 via-white to-zinc-50 dark:from-black dark:via-zinc-950 dark:to-black">
      {/* Navigation Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-sm dark:bg-black/80">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold">
              E2EE
            </div>
            <span className="text-xl font-semibold">Secure Messaging</span>
          </div>
          
          <nav className="flex items-center gap-4">
            {isAuthenticated ? (
              <>
                <span className="text-sm text-muted-foreground">
                  Welcome, <span className="font-medium text-foreground">{user?.username}</span>
                </span>
                <Button variant="outline" size="sm" onClick={logout}>
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/login">Sign In</Link>
                </Button>
                <Button size="sm" asChild>
                  <Link href="/register">Get Started</Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
        <div className="mx-auto max-w-4xl text-center mb-16">
          <Badge variant="outline" className="mb-4">
            End-to-End Encrypted
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl mb-6 bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
            Secure Communication
            <br />
            <span className="text-primary">Without Compromise</span>
          </h1>
          <p className="mx-auto max-w-2xl text-lg sm:text-xl text-muted-foreground mb-8 leading-relaxed">
            A secure end-to-end encrypted messaging and file-sharing system that ensures 
            your messages never exist in plaintext outside your device. Built with hybrid 
            cryptography for maximum privacy and security.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {!isAuthenticated && (
              <>
                <Button size="lg" asChild>
                  <Link href="/register">Create Account</Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/login">Sign In</Link>
                </Button>
              </>
            )}
            {isAuthenticated && (
              <Button size="lg" variant="outline" asChild>
                <Link href="/dashboard">Go to Dashboard</Link>
              </Button>
            )}
          </div>
        </div>

        {/* Features Grid */}
        <div className="mx-auto max-w-6xl mb-16">
          <h2 className="text-2xl font-semibold text-center mb-8">
            Security Features
          </h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>🔐 Client-Side Encryption</CardTitle>
                <CardDescription>
                  All messages and files are encrypted on your device before transmission
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Using AES-256-GCM encryption, your data is protected with industry-standard cryptography.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>🔑 Secure Key Exchange</CardTitle>
                <CardDescription>
                  Custom ECDH-based protocol with digital signatures prevents MITM attacks
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  RSA-2048 key pairs and ECDH ensure only you and your recipient can decrypt messages.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>🛡️ Replay Attack Protection</CardTitle>
                <CardDescription>
                  Advanced protection using nonces, timestamps, and sequence numbers
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Multiple layers of protection ensure messages cannot be intercepted and replayed.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>🔒 Private Key Security</CardTitle>
                <CardDescription>
                  Your private keys never leave your device and are stored securely in IndexedDB
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Server cannot access or view your private keys. Complete client-side key management.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>📁 Encrypted File Sharing</CardTitle>
                <CardDescription>
                  Share files securely with client-side encryption before upload
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Files are encrypted on your device before being sent to the server.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>📊 Security Logging</CardTitle>
                <CardDescription>
                  Comprehensive audit trail of all security-relevant events
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Track authentication attempts, key exchanges, and security events for monitoring.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Technology Stack */}
        <div className="mx-auto max-w-4xl">
          <Card className="border-2">
            <CardHeader>
              <CardTitle>Technology Stack</CardTitle>
              <CardDescription>
                Built with modern, secure technologies
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-4 rounded-lg bg-muted/50">
                  <div className="font-semibold mb-1">Frontend</div>
                  <div className="text-sm text-muted-foreground">Next.js + React</div>
                </div>
                <div className="text-center p-4 rounded-lg bg-muted/50">
                  <div className="font-semibold mb-1">Backend</div>
                  <div className="text-sm text-muted-foreground">NestJS + MongoDB</div>
                </div>
                <div className="text-center p-4 rounded-lg bg-muted/50">
                  <div className="font-semibold mb-1">Crypto</div>
                  <div className="text-sm text-muted-foreground">Web Crypto API</div>
                </div>
                <div className="text-center p-4 rounded-lg bg-muted/50">
                  <div className="font-semibold mb-1">Storage</div>
                  <div className="text-sm text-muted-foreground">IndexedDB</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Footer */}
        <footer className="mt-20 pt-8 border-t text-center text-sm text-muted-foreground">
          <p>
            Secure End-to-End Encrypted Messaging & File-Sharing System
          </p>
          <p className="mt-2">
            Information Security Project - BSSE 7th Semester
          </p>
        </footer>
      </main>
    </div>
  );
}
