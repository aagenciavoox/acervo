import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { BookOpen, Lock, ArrowRight, RefreshCw } from 'lucide-react';
import { changeOwnerAccess } from '../lib/bibliographic/client';

type State = 'checking'|'locked'|'open'|'unavailable';
export function AcervoAccessGate({ children }: { children: ReactNode }) {
  const [state,setState] = useState<State>('checking');
  const [password,setPassword] = useState('');
  const [error,setError] = useState('');
  const [submitting,setSubmitting] = useState(false);
  const check = useCallback(async () => {
    try {
      const res = await fetch('/api/bibliographic/providers', {credentials:'same-origin',headers:{Accept:'application/json'},cache:'no-store'});
      if (!res.ok) throw Error('Acesso indisponível');
      const info = await res.json();
      if (!info.serverProxyActive) throw Error('Acesso indisponível');
      if (info.ownerAuthorized || (!info.ownerAccessRequired && !info.ownerAccessAvailable)) setState('open');
      else if (info.ownerAccessAvailable) setState('locked');
      else setState('unavailable');
    } catch {
      // The production app must never skip its password screen after a network error.
      setState(import.meta.env.DEV ? 'open' : 'unavailable');
    }
  },[]);
  useEffect(()=>{
    void check();
    const lock=()=>{setPassword('');setError('');setState('locked');};
    window.addEventListener('acervo:locked',lock);
    return ()=>window.removeEventListener('acervo:locked',lock);
  },[check]);
  const unlock = async () => {
    setSubmitting(true);
    setError('');
    try {
      await changeOwnerAccess(password);
      setPassword('');
      await check();
    } catch(e) {
      setError(e instanceof Error ? e.message : 'Não foi possível abrir o Acervo.');
    } finally { setSubmitting(false); }
  };
  if (state === 'open') return <>{children}</>;
  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-[#f5f5ef] text-[#222d27]">
      <div className="w-full max-w-[390px]">
        <div className="mb-8 flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-[#1e5641] text-white flex items-center justify-center"><BookOpen size={25} aria-hidden="true"/></div>
          <div><h1 className="font-semibold text-2xl tracking-tight">Acervo</h1><p className="text-sm text-[#617066]">Biblioteca pessoal</p></div>
        </div>
        <section className="rounded-xl border border-[#dce1d9] bg-white p-6 shadow-sm">
          {state === 'checking' ? <p role="status" className="flex items-center gap-2 text-sm"><RefreshCw size={16} className="animate-spin"/>Verificando acesso…</p> :
            state === 'unavailable' ? <div className="space-y-4"><p role="alert" className="text-sm">Não foi possível verificar o acesso. Confira a conexão e tente novamente.</p><button className="rounded-md bg-[#1e5641] text-white px-4 py-2" onClick={()=>{setState('checking');void check();}}>Tentar novamente</button></div> :
              <form className="space-y-4" onSubmit={e=>{e.preventDefault();void unlock();}}>
                <h2 className="flex items-center gap-2 font-semibold text-lg"><Lock size={18} aria-hidden="true"/>Acesso ao acervo</h2>
                <label className="block text-sm font-medium" htmlFor="acervo-password">Senha</label>
                <input id="acervo-password" className="w-full border border-[#ccd5cc] rounded-md px-3 py-3 focus:outline focus:outline-[#1e5641]" autoFocus autoComplete="current-password" type="password" value={password} onChange={e=>setPassword(e.target.value)} required />
                {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
                <button type="submit" disabled={submitting||!password} className="w-full flex items-center justify-center gap-2 py-3 bg-[#1e5641] text-white rounded-md font-semibold disabled:opacity-60">{submitting?'Verificando…':'Abrir acervo'} <ArrowRight size={16} aria-hidden="true"/></button>
              </form>
          }
        </section>
      </div>
    </main>
  );
}
