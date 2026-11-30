import { useEffect, useState } from 'react';

import { Bloc } from '@/bloc/Bloc';

/**
 * Hook Genérico `useBloc` (`src/bloc/useBloc.ts`)
 *
 * Conecta cualquier componente funcional de React Native al `Observable` `state$`
 * de un BLoC y garantiza la limpieza automática de la suscripción (`unsubscribe`)
 * cuando el componente se desmonta, evitando fugas de memoria.
 */

export function useBloc<Event, State>(bloc: Bloc<Event, State>): State {
  const [state, setState] = useState<State>(() => bloc.currentState);

  useEffect(() => {
    setState(bloc.currentState);
    const subscription = bloc.state$.subscribe((nextState) => {
      setState(nextState);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [bloc]);

  return state;
}
