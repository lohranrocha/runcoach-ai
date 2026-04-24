import { redirect } from 'next/navigation'

// Redireciona a raiz para /login — o middleware cuida do fluxo autenticado.
export default function RootPage() {
  redirect('/login')
}
