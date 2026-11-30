import { ServiceModel } from '@/models/ServiceModel';

/**
 * Estados de Servicios (`src/bloc/service/ServiceState.ts`)
 */

export type ServiceStatus =
  | 'initial'
  | 'loading'
  | 'loaded'
  | 'saving'
  | 'saved'
  | 'error';

export interface ServiceState {
  status: ServiceStatus;
  services: ServiceModel[];
  allServices: ServiceModel[];
  searchQuery: string;
  errorMessage: string | null;
  successMessage: string | null;
}

export const initialServiceState: ServiceState = {
  status: 'initial',
  services: [],
  allServices: [],
  searchQuery: '',
  errorMessage: null,
  successMessage: null,
};
