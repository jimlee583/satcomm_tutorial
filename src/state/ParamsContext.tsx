import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_PARAMS, validateParams, type SystemParams, type ValidationResult } from '../sim/params';
import { computeDerived, type DerivedQuantities } from '../sim/derived';

interface ParamsCtx {
  /** What the user has typed (may be invalid). */
  draft: SystemParams;
  setDraft: (p: SystemParams) => void;
  reset: () => void;
  validation: ValidationResult;
  /** Last valid parameter set; the only one passed to the simulation. */
  params: SystemParams;
  derived: DerivedQuantities;
}

const Ctx = createContext<ParamsCtx | null>(null);

export function ParamsProvider({ children }: { children: ReactNode }) {
  const [draft, setDraftState] = useState<SystemParams>(DEFAULT_PARAMS);
  const [params, setParams] = useState<SystemParams>(DEFAULT_PARAMS);
  const validation = useMemo(() => validateParams(draft), [draft]);

  const setDraft = (p: SystemParams) => {
    setDraftState(p);
    if (validateParams(p).errors.length === 0) setParams(p);
  };

  const value = useMemo<ParamsCtx>(
    () => ({
      draft,
      setDraft,
      reset: () => setDraft(DEFAULT_PARAMS),
      validation,
      params,
      derived: computeDerived(params),
    }),
    [draft, params, validation],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useParams(): ParamsCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useParams must be used inside ParamsProvider');
  return ctx;
}
