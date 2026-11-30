import { BehaviorSubject, type Observable, Subject, type Subscription } from 'rxjs';

/**
 * Clase Base Abstracta BLoC (`src/bloc/Bloc.ts`)
 *
 * Implementa el núcleo del patrón BLoC (Business Logic Component) usando RxJS:
 * - `eventSubject` (`Subject<Event>`): canal de entrada donde la vista/controller
 *   despacha eventos mediante `add(event)`.
 * - `stateSubject` (`BehaviorSubject<State>`): canal de salida reactivo que conserva
 *   el último estado emitido y lo difunde a través del `Observable` `state$`.
 * - Desacopla completamente la lógica de negocio de los componentes React Native.
 */

export abstract class Bloc<Event, State> {
  private readonly eventSubject = new Subject<Event>();
  private readonly stateSubject: BehaviorSubject<State>;
  private readonly eventSubscription: Subscription;
  private isDisposed = false;

  protected constructor(initialState: State) {
    this.stateSubject = new BehaviorSubject<State>(initialState);
    this.eventSubscription = this.eventSubject.subscribe((event) => {
      void this.handleEventSafely(event);
    });
  }

  /**
   * Stream Observable de solo lectura al que se suscriben las vistas mediante `useBloc`.
   */
  public get state$(): Observable<State> {
    return this.stateSubject.asObservable();
  }

  /**
   * Acceso sincrónico al estado actual almacenado en el `BehaviorSubject`.
   */
  public get currentState(): State {
    return this.stateSubject.getValue();
  }

  /**
   * Envía un evento al BLoC para ser procesado.
   */
  public add(event: Event): void {
    if (this.isDisposed) {
      return;
    }
    this.eventSubject.next(event);
  }

  /**
   * Emite un nuevo estado hacia todos los suscriptores activos.
   */
  protected emit(nextState: State): void {
    if (this.isDisposed) {
      return;
    }
    this.stateSubject.next(nextState);
  }

  /**
   * Cada subclase BLoC implementa aquí el mapeo `Event -> State(s)`.
   */
  protected abstract onEvent(event: Event): Promise<void> | void;

  private async handleEventSafely(event: Event): Promise<void> {
    try {
      await this.onEvent(event);
    } catch (error) {
      // Las subclases manejan sus propios estados de error; este resguardo evita
      // promesas rechazadas sin capturar en el flujo RxJS.
      if (__DEV__) {
        console.warn('[BLoC] Error no controlado procesando evento:', error);
      }
    }
  }

  /**
   * Libera las suscripciones y cierra los streams RxJS al destruir el BLoC.
   */
  public dispose(): void {
    if (this.isDisposed) {
      return;
    }
    this.isDisposed = true;
    this.eventSubscription.unsubscribe();
    this.eventSubject.complete();
    this.stateSubject.complete();
  }
}
