/**
 * Eventos de Servicios (`src/bloc/service/ServiceEvent.ts`)
 */

export type ServiceEvent =
  | { type: 'LOAD_ALL_SERVICES' }
  | { type: 'LOAD_SERVICES_BY_ESTABLISHMENT'; payload: { establishmentId: string } }
  | { type: 'SEARCH_SERVICES'; payload: { query: string; establishmentId?: string } }
  | {
      type: 'CREATE_SERVICE';
      payload: {
        establishmentId: string;
        name: string;
        description: string;
        price: number;
        durationMinutes: number;
      };
    }
  | {
      type: 'UPDATE_SERVICE';
      payload: {
        id: string;
        establishmentId: string;
        name: string;
        description: string;
        price: number;
        durationMinutes: number;
      };
    }
  | { type: 'DELETE_SERVICE'; payload: { serviceId: string } }
  | { type: 'CLEAR_SERVICE_MESSAGES' }
  | { type: 'RESET_SERVICES' };
