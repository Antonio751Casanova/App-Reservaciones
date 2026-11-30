import { EstablishmentModel } from '@/models/EstablishmentModel';

/**
 * Estados de Establecimientos (`src/bloc/establishment/EstablishmentState.ts`)
 */

export type EstablishmentStatus =
  | 'initial'
  | 'loading'
  | 'loaded'
  | 'saving'
  | 'saved'
  | 'error';

export interface EstablishmentState {
  status: EstablishmentStatus;
  establishments: EstablishmentModel[];
  selectedEstablishment: EstablishmentModel | null;
  adminEstablishment: EstablishmentModel | null;
  errorMessage: string | null;
  successMessage: string | null;
}

export const initialEstablishmentState: EstablishmentState = {
  status: 'initial',
  establishments: [],
  selectedEstablishment: null,
  adminEstablishment: null,
  errorMessage: null,
  successMessage: null,
};
