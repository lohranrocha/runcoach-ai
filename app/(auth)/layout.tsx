export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight">RunCoach AI</h1>
          <p className="text-muted-foreground mt-1 text-sm">Seu coach de corrida com inteligência artificial</p>
        </div>
        {children}
      </div>
    </main>
  )
}
